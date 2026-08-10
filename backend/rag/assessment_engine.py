"""
Fenwick Assessment Engine
The core of Fenwick — generates quiz questions and evaluates answers using Ollama.
"""

import json
import logging
import re
from typing import List, Optional
from langchain_ollama import ChatOllama
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage

from .embedder import similarity_search

logger = logging.getLogger(__name__)

OLLAMA_URL = __import__('os').getenv("OLLAMA_BASE_URL", "http://localhost:11434")
LLM_MODEL = __import__('os').getenv("DEFAULT_LLM_MODEL", "llama3.2:3b")
CHAT_LLM_MODEL = __import__('os').getenv("CHAT_LLM_MODEL", "llama3.2:1b")


def get_llm(temperature: float = 0.3, num_predict: int = 2048, json_mode: bool = True, model: str = None):
    kwargs = dict(
        model=model or LLM_MODEL,
        base_url=OLLAMA_URL,
        temperature=temperature,
        num_predict=num_predict,
    )
    if json_mode:
        kwargs["format"] = "json"
    return ChatOllama(**kwargs)


def get_context_for_topic(document_id: str, topic_hint: str = "", k: int = 6) -> str:
    """Retrieve relevant document chunks to base questions on."""
    query = topic_hint if topic_hint else "key concepts important facts definitions"
    docs = similarity_search(query, document_id=document_id, k=k)
    if not docs:
        return ""
    return "\n\n---\n\n".join([d.page_content for d in docs])


def generate_questions(
    document_id: str,
    question_type: str = "mixed",
    difficulty: str = "medium",
    count: int = 5,
    topic_hint: str = ""
) -> List[dict]:
    """
    Generate assessment questions from document content.
    Returns a list of question dicts.
    """
    context = get_context_for_topic(document_id, topic_hint, k=8)
    if not context:
        raise ValueError("No content found for this document. Make sure it was processed successfully.")

    type_instructions = {
        "mcq": "Generate ONLY multiple choice questions with exactly 4 options (A, B, C, D).",
        "short_answer": "Generate ONLY short answer questions requiring a 1-3 sentence response.",
        "true_false": "Generate ONLY true/false questions.",
        "mixed": "Generate a mix of multiple choice (MCQ), short answer, and true/false questions."
    }

    difficulty_instructions = {
        "easy": "Focus on basic recall and simple comprehension. Questions should be straightforward.",
        "medium": "Include application and analysis questions. Require some understanding beyond recall.",
        "hard": "Focus on analysis, synthesis, and evaluation. Questions should require deep understanding."
    }

    system_prompt = """You are an educational assessment generator.
Generate quiz questions as a JSON object with a single key "questions" containing an array of question objects.
Output ONLY the JSON object, nothing else."""

    topic_rule = ""
    if topic_hint:
        topic_rule = f"""- The topic focus "{topic_hint}" tells you WHERE in the material to draw questions from — it is a subject area, not an answer. Do NOT make "{topic_hint}" itself the correct_answer unless the question is literally asking to name or define that exact concept. Each question's correct_answer must directly and specifically answer that question's own question_text."""

    user_prompt = f"""Study material:
{context}

Generate exactly {count} quiz questions.
Rules:
- {type_instructions.get(question_type, type_instructions['mixed'])}
- {difficulty_instructions.get(difficulty, difficulty_instructions['medium'])}
- Base questions ONLY on the provided material.
- Each question's correct_answer must be a direct, specific answer to that exact question_text — verify internally that the answer actually answers the question before including it.
- For True/False (true_false) questions:
  * If the statement in question_text is TRUE according to the study material, correct_answer MUST be "True".
  * If the statement in question_text is FALSE (incorrect, contradictory, or fabricated) according to the study material, correct_answer MUST be "False".
  * Never label a statement as "False" if the study material actually supports it or states it is true.
  * Double check your assignments: read the statement, read the study material, and verify that the correct_answer correctly matches the truth value.
{topic_rule}

You must generate exactly {count} questions in the array below — not fewer.

Output ONLY this JSON object (no other text):
{{
  "questions": [
    {{
      "question_text": "question here",
      "question_type": "mcq" or "short_answer" or "true_false",
      "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}} or null,
      "correct_answer": "A" or "True" or "False" or "model answer text",
      "explanation": "brief explanation",
      "difficulty": "{difficulty}"
    }}
  ]
}}"""

    llm = get_llm(temperature=0.4, num_predict=2048)
    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt)
    ]

    response = llm.invoke(messages)
    raw = response.content.strip()

    # Remove markdown code blocks if present
    raw = re.sub(r'```(?:json)?\s*', '', raw)
    raw = re.sub(r'```', '', raw)
    raw = raw.strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}\nRaw: {raw[:500]}")
        raise ValueError("The AI returned an unexpected format. Please try again.")

    # Handle both a bare array and a single object (or {"questions": [...]})
    if isinstance(parsed, list):
        questions = parsed
    elif isinstance(parsed, dict) and "questions" in parsed and isinstance(parsed["questions"], list):
        questions = parsed["questions"]
    elif isinstance(parsed, dict):
        questions = [parsed]
    else:
        logger.error(f"Unexpected JSON shape: {raw[:500]}")
        raise ValueError("The AI returned an unexpected format. Please try again.")

    # Validate and clean up
    validated = []
    for i, q in enumerate(questions):
        if not q.get("question_text") or not q.get("correct_answer"):
            continue
            
        q_type = q.get("question_type", "short_answer")
        correct = str(q.get("correct_answer")).strip()
        
        # Auto-correct true_false type if the answer is True/False
        if correct.lower() in ["true", "false"]:
            q_type = "true_false"
            correct = "True" if correct.lower() == "true" else "False"

        validated.append({
            "question_text": q["question_text"],
            "question_type": q_type,
            "options": q.get("options"),
            "correct_answer": correct,
            "explanation": q.get("explanation", ""),
            "difficulty": q.get("difficulty", difficulty),
            "order_index": i
        })

    return validated


def evaluate_answer(
    question_text: str,
    question_type: str,
    correct_answer: str,
    user_answer: str,
    explanation: str = "",
    options: dict = None
) -> dict:
    """
    Evaluate a user's answer and return score + feedback.
    For MCQ and T/F, uses exact matching. For short answer, uses LLM.
    """
    user_answer_clean = user_answer.strip()
    correct_answer_clean = correct_answer.strip()

    # Auto-detect true_false type based on correct_answer content
    if correct_answer_clean.lower() in ["true", "false"]:
        question_type = "true_false"

    # --- MCQ: exact match ---
    if question_type == "mcq":
        is_correct = user_answer_clean.upper() == correct_answer_clean.upper()
        score = 1.0 if is_correct else 0.0
        if is_correct:
            feedback = f"Correct! {explanation}"
        else:
            option_text = ""
            if options and correct_answer_clean.upper() in options:
                option_text = f" ({options[correct_answer_clean.upper()]})"
            feedback = f"Incorrect. The correct answer is {correct_answer_clean}{option_text}. {explanation}"
        return {"is_correct": is_correct, "score": score, "feedback": feedback}

    # --- True/False: robust exact match ---
    if question_type == "true_false":
        user_norm = user_answer_clean.lower()
        correct_norm = correct_answer_clean.lower()
        
        # Map common representations of true/false
        user_val = None
        if user_norm in ["true", "t", "yes", "y", "correct"]:
            user_val = "true"
        elif user_norm in ["false", "f", "no", "n", "incorrect"]:
            user_val = "false"
        else:
            # Fallback to starting letter/spelling similarity
            if user_norm.startswith("t") or user_norm.startswith("y"):
                user_val = "true"
            elif user_norm.startswith("f") or user_norm.startswith("n"):
                user_val = "false"
                
        correct_val = "true" if correct_norm == "true" else "false"
        is_correct = user_val == correct_val
        score = 1.0 if is_correct else 0.0
        feedback = f"Correct! {explanation}" if is_correct else f"Incorrect. The answer is {correct_answer_clean}. {explanation}"
        return {"is_correct": is_correct, "score": score, "feedback": feedback}

    # --- Short Answer: LLM-based evaluation ---
    system_prompt = """You are a fair and thorough academic examiner.
Evaluate the student's answer and respond with valid JSON only."""

    user_prompt = f"""Question: {question_text}

Model Answer: {correct_answer}

Student's Answer: {user_answer_clean}

Evaluate the student's answer for accuracy and completeness.
Respond with this JSON only:
{{
  "score": 0.0 to 1.0,
  "is_correct": true if score >= 0.7 else false,
  "feedback": "Brief feedback in 1-2 short sentences: what was correct or missed."
}}"""

    raw = ""
    try:
        llm = get_llm(temperature=0.1, num_predict=2048)
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
        response = llm.invoke(messages)
        raw = response.content.strip()
        raw = re.sub(r'```(?:json)?\s*', '', raw)
        raw = re.sub(r'```', '', raw).strip()
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        if not json_match:
            start = raw.find('{')
            end = raw.rfind('}')
            if start != -1 and end != -1:
                json_match_str = raw[start:end+1]
            else:
                raise ValueError("No JSON found")
        else:
            json_match_str = json_match.group()
        result = json.loads(json_match_str)
        score = float(result.get("score", 0.0))
        return {
            "is_correct": score >= 0.7,
            "score": score,
            "feedback": result.get("feedback", "Answer evaluated.")
        }
    except Exception as e:
        logger.error(f"LLM evaluation failed: {e}\nRaw response: {raw[:500]}")

    # Fallback: simple keyword match
    score = 0.3 if any(w in user_answer_clean.lower() for w in correct_answer.lower().split()) else 0.0
    return {
        "is_correct": False,
        "score": score,
        "feedback": f"Could not fully evaluate your answer. Model answer: {correct_answer}"
    }


def sanitize_message_content(content: str) -> str:
    """Strips any transcript-like header/dialogue prefixes from chat history messages."""
    if not content:
        return ""
    lines = content.split("\n")
    clean_lines = []
    for line in lines:
        line_lower = line.lower().strip()
        # Discard lines that look like dialogue transcript lines
        if (line_lower.startswith("student request:") or 
            line_lower.startswith("student:") or 
            line_lower.startswith("fenwick:") or 
            line_lower.startswith("student inquiry:") or
            line_lower.startswith("student's input:") or
            line_lower.startswith("student's answer:") or
            line_lower.startswith("student's response:") or
            line_lower.startswith("[evaluate student response]")):
            continue
        clean_lines.append(line)
    return "\n".join(clean_lines).strip()


def chat_with_document(
    document_id: str,
    user_message: str,
    chat_history: List[dict] = None
) -> str:
    """General Q&A chat with a document."""
    # Check if the message is casual small talk to avoid loading heavy context or running local LLM
    clean_msg = user_message.strip().lower().strip("!.,? ")
    small_talk_words = {"hi", "hello", "hey", "thanks", "thank you", "ty", "okay", "ok", "great", "awesome", "bye", "goodbye", "cool", "fine", "yes", "no"}
    
    # Increased length threshold to 25 to catch combined phrases like "okay, thank you"
    is_small_talk = clean_msg in small_talk_words or (len(clean_msg) < 25 and any(w in clean_msg for w in ["thank", "hey", "hello", "hi", "ok", "bye", "cool", "great", "awesome"]))

    if is_small_talk:
        if any(w in clean_msg for w in ["thank", "ty"]):
            return "You're welcome! Let me know if you have any other questions about the document."
        elif any(w in clean_msg for w in ["hi", "hello", "hey"]):
            return "Hello! I'm here to help you study. What would you like to learn from the document today?"
        elif any(w in clean_msg for w in ["ok", "okay", "great", "awesome", "cool", "fine"]):
            return "Awesome! Let me know when you're ready for your next question or concept to study."
        else:
            return "Sure! Let me know how I can help you study the document."

    # Look for the last assistant question in the history to handle "I don't know" scenarios
    previous_question = ""
    if chat_history:
        for msg in reversed(chat_history):
            if msg["role"] == "assistant":
                content_strip = msg["content"].strip()
                if "?" in content_strip:
                    # Filter out conversational meta-questions
                    content_lower = content_strip.lower()
                    meta_phrases = [
                        "explore further", "would you like to learn", "how can i help you", 
                        "what would you like to", "what question would you", "anything else you would like",
                        "what specific stage", "what specific aspect"
                    ]
                    if any(p in content_lower for p in meta_phrases):
                        continue
                    if "Fenwick:" in content_strip:
                        parts = content_strip.split("Fenwick:")
                        content_strip = parts[-1].split("Student:")[0].strip()
                    previous_question = content_strip
                    break

    dont_know_phrases = {"i don't know", "i dont know", "don't know", "dont know", "idk", "no idea", "what is the answer", "tell me the answer", "explain it", "explain it to me"}
    says_dont_know = clean_msg in dont_know_phrases or any(p in clean_msg for p in ["don't know", "dont know", "no idea", "what is the answer", "tell me the answer"])

    # Detect commands/pill actions to skip answer evaluation
    is_command = any(p in clean_msg for p in [
        "summarize key topics", "summarize", "quiz me on a concept", "quiz me", "key definitions", 
        "list definitions", "study guide", "hello", "hi", "hey", "thanks", "thank you", "ask any question"
    ])

    # Explicitly check if user wants to start a quiz question
    is_quiz_request = any(p in clean_msg for p in ["quiz me", "ask me a question", "ask any question", "test my understanding"])

    if is_quiz_request:
        # Search using general study topics for the document
        context_docs = similarity_search("key concepts document content study questions", document_id=document_id, k=10)
        context = "\n\n---\n\n".join([d.page_content for d in context_docs])

        system_prompt = """You are Fenwick, an intelligent offline study tutor. Fulfill the following instructions:
1. The student wants you to quiz them on the document content.
2. Ask them exactly ONE clear, challenging study question based on the DOCUMENT CONTENT.
3. Do NOT ask them what they want to explore or study; ask the study question directly.
CRITICAL: Do NOT output conversational transcript logs or labels like 'Student:' or 'Fenwick:'."""

        user_prompt = f"""=== DOCUMENT CONTENT ===
{context}
=== END DOCUMENT CONTENT ===

Please ask me a study question from the document."""

        # Clear history to prevent history bias / repetitions
        chat_history = []

    elif says_dont_know and previous_question:
        # Search the document database using the previous question for context
        context_docs = similarity_search(previous_question, document_id=document_id, k=10)
        context = "\n\n---\n\n".join([d.page_content for d in context_docs])
        
        system_prompt = """You are Fenwick, an intelligent offline study tutor. The student does not know the answer to your question.
Fulfill their request by explaining the correct answer clearly and concisely based on the DOCUMENT CONTENT.
At the end of your explanation, ask a NEW question from the document to keep the study session going.
Do NOT repeat the previous question. Do NOT output dialogue logs or labels like 'Student:' or 'Fenwick:'."""

        user_prompt = f"""=== DOCUMENT CONTENT ===
{context}
=== END DOCUMENT CONTENT ===

STUDENT INQUIRY:
Explain the answer to your previous question: '{previous_question}'"""

        # Clear history to prevent history bias / repetitions
        chat_history = []

    elif previous_question and not is_command:
        # The user is answering the previous question!
        context_docs = similarity_search(previous_question, document_id=document_id, k=10)
        context = "\n\n---\n\n".join([d.page_content for d in context_docs])
        
        system_prompt = """You are Fenwick, an intelligent offline study tutor. The student is answering your previous question. Fulfill the following instructions:
1. Start your response by stating if their answer is [CORRECT], [PARTIALLY CORRECT], or [INCORRECT] compared to the DOCUMENT CONTENT.
2. Provide a very brief (1-2 sentences), concise explanation of the correct concept. Avoid long lists.
3. End by asking a NEW study question from the document context to continue the session.
CRITICAL: Do NOT repeat the previous question. Do NOT output dialogue logs or labels like 'Student:' or 'Fenwick:'."""

        user_prompt = f"""=== DOCUMENT CONTENT ===
{context}
=== END DOCUMENT CONTENT ===

Please perform the following Tutor Evaluation task:
1. Review the Question Asked: "{previous_question}"
2. Review the Student's Answer: "{user_message}"
3. Output the evaluation (state CORRECT/INCORRECT, explain, and ask a new follow-up study question).

Evaluation:"""

        # Clear history to prevent history bias / repetitions
        chat_history = []

    else:
        context_docs = similarity_search(user_message, document_id=document_id, k=10)
        context = "\n\n---\n\n".join([d.page_content for d in context_docs])
        
        system_prompt = """You are Fenwick, an intelligent offline study assistant helping a student study an uploaded document.
The text under "DOCUMENT CONTENT" below is always the actual uploaded document — it has already been provided to you. Never say a document is missing or not mentioned; it is always present in this prompt.
Answer questions based on the provided document content. Be clear, educational, concise, and brief. Avoid long lists unless explicitly requested.
If the student requests a summary, definitions list, or a study guide (e.g. via the quick action pills), fulfill their request directly and completely. Do NOT ask them another question or quiz them if they just asked you for a summary or study guide.
CRITICAL: Do NOT output conversational transcript logs or labels like 'Student:' or 'Fenwick:'."""

        user_prompt = f"""=== DOCUMENT CONTENT ===
{context}
=== END DOCUMENT CONTENT ===

STUDENT INQUIRY:
{user_message}"""

    messages = [
        SystemMessage(content=system_prompt)
    ]

    # Append history as native message objects so the model understands multi-turn chat
    if chat_history:
        for msg in chat_history[-6:]:  # last 3 exchanges
            content = sanitize_message_content(msg["content"])
            if not content.strip():
                continue
            if msg["role"] == "user":
                messages.append(HumanMessage(content=content))
            else:
                messages.append(AIMessage(content=content))

    messages.append(HumanMessage(content=user_prompt))

    llm = get_llm(temperature=0.3, num_predict=800, json_mode=False, model=CHAT_LLM_MODEL)
    response = llm.invoke(messages)
    
    # Post-process response to strip any trailing transcript hallucinations
    return sanitize_message_content(response.content)


def generate_flashcards(document_id: str, count: int = 10) -> List[dict]:
    """Extract key terms and definitions from the document to create flashcards."""
    # Retrieve key terms and definitions from document chunks
    from .assessment_engine import get_context_for_topic
    context = get_context_for_topic(document_id, "key concepts vocabulary terms definitions", k=6)

    system_prompt = """You are an offline learning assistant. Your task is to generate a set of educational flashcards from the provided document content.
Each flashcard must contain:
1. "front": A key term, concept name, or question.
2. "back": A clear, concise definition or explanation of the term.

CRITICAL: Return ONLY a valid JSON object containing a list of flashcards. Do NOT output any markdown tags (like ```json), explanations, or trailing text.
Your output must conform EXACTLY to this schema:
{
  "flashcards": [
    {
      "front": "Term or concept name",
      "back": "Concisely defined meaning or explanation (1-2 sentences)"
    }
  ]
}"""

    user_prompt = f"""=== DOCUMENT CONTENT ===
{context}
=== END DOCUMENT CONTENT ===

Generate exactly {count} study flashcards from the document content."""

    try:
        llm = get_llm(temperature=0.4, num_predict=1024, json_mode=True)
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
        response = llm.invoke(messages)
        raw = response.content.strip()

        # Parse JSON output safely
        raw = re.sub(r'```(?:json)?\s*', '', raw)
        raw = re.sub(r'```', '', raw).strip()
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
        else:
            data = json.loads(raw)

        return data.get("flashcards", [])
    except Exception as e:
        logger.error(f"Flashcard generation failed: {e}")
        return []

