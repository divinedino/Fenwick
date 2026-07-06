"""
Fenwick Assessment Engine
The core of Fenwick — generates quiz questions and evaluates answers using Ollama.
"""

import json
import logging
import re
from typing import List, Optional
from langchain_ollama import ChatOllama
from langchain_core.messages import HumanMessage, SystemMessage

from .embedder import similarity_search

logger = logging.getLogger(__name__)

OLLAMA_URL = __import__('os').getenv("OLLAMA_BASE_URL", "http://localhost:11434")
LLM_MODEL = __import__('os').getenv("DEFAULT_LLM_MODEL", "llama3.2:3b")


def get_llm(temperature: float = 0.3):
    return ChatOllama(
        model=LLM_MODEL,
        base_url=OLLAMA_URL,
        temperature=temperature
    )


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
Generate quiz questions as a JSON array. Output ONLY the JSON array, nothing else.
No explanations, no markdown, no code blocks. Just the raw JSON array starting with [ and ending with ]."""

    user_prompt = f"""Study material:
{context}

Generate exactly {count} quiz questions.
Rules:
- {type_instructions.get(question_type, type_instructions['mixed'])}
- {difficulty_instructions.get(difficulty, difficulty_instructions['medium'])}
- Base questions ONLY on the provided material.

Output ONLY this JSON array (no other text):
[
  {{
    "question_text": "question here",
    "question_type": "mcq" or "short_answer" or "true_false",
    "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}} or null,
    "correct_answer": "A" or "True" or "False" or "model answer text",
    "explanation": "brief explanation",
    "difficulty": "{difficulty}"
  }}
]"""

    llm = get_llm(temperature=0.4)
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

    # Extract JSON array — find first [ to last ]
    start = raw.find('[')
    end = raw.rfind(']')
    if start == -1 or end == -1 or end <= start:
        logger.error(f"No JSON array found in LLM response: {raw[:500]}")
        raise ValueError("The AI returned an unexpected format. Please try again.")

    json_match_str = raw[start:end+1]

    try:
        questions = json.loads(json_match_str)
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}\nRaw: {raw[:500]}")
        raise ValueError("The AI returned an unexpected format. Please try again.")

    # Validate and clean up
    validated = []
    for i, q in enumerate(questions):
        if not q.get("question_text") or not q.get("correct_answer"):
            continue
        validated.append({
            "question_text": q["question_text"],
            "question_type": q.get("question_type", "short_answer"),
            "options": q.get("options"),
            "correct_answer": q["correct_answer"],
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

    # --- MCQ: exact match ---
    if question_type == "mcq":
        is_correct = user_answer_clean.upper() == correct_answer.strip().upper()
        score = 1.0 if is_correct else 0.0
        if is_correct:
            feedback = f"Correct! {explanation}"
        else:
            option_text = ""
            if options and correct_answer.upper() in options:
                option_text = f" ({options[correct_answer.upper()]})"
            feedback = f"Incorrect. The correct answer is {correct_answer}{option_text}. {explanation}"
        return {"is_correct": is_correct, "score": score, "feedback": feedback}

    # --- True/False: exact match ---
    if question_type == "true_false":
        user_norm = user_answer_clean.lower()
        correct_norm = correct_answer.strip().lower()
        is_correct = user_norm == correct_norm or user_norm[0] == correct_norm[0]
        score = 1.0 if is_correct else 0.0
        feedback = f"Correct! {explanation}" if is_correct else f"Incorrect. The answer is {correct_answer}. {explanation}"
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
  "feedback": "Constructive feedback explaining what was correct, what was missed, and the key point from the model answer."
}}"""

    try:
        llm = get_llm(temperature=0.1)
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
        logger.error(f"LLM evaluation failed: {e}")

    # Fallback: simple keyword match
    score = 0.3 if any(w in user_answer_clean.lower() for w in correct_answer.lower().split()) else 0.0
    return {
        "is_correct": False,
        "score": score,
        "feedback": f"Could not fully evaluate your answer. Model answer: {correct_answer}"
    }


def chat_with_document(
    document_id: str,
    user_message: str,
    chat_history: List[dict] = None
) -> str:
    """General Q&A chat with a document."""
    context_docs = similarity_search(user_message, document_id=document_id, k=5)
    context = "\n\n---\n\n".join([d.page_content for d in context_docs])

    history_text = ""
    if chat_history:
        for msg in chat_history[-6:]:  # last 3 exchanges
            role = "Student" if msg["role"] == "user" else "Fenwick"
            history_text += f"{role}: {msg['content']}\n"

    system_prompt = """You are Fenwick, an intelligent offline study assistant.
Answer questions based on the provided document content.
Be clear, educational, and concise. If the answer is not in the document, say so honestly."""

    user_prompt = f"""Document content:
{context}

{"Previous conversation:\n" + history_text if history_text else ""}

Student question: {user_message}"""

    llm = get_llm(temperature=0.3)
    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt)
    ]
    response = llm.invoke(messages)
    return response.content
