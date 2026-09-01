"""
Fenwick Backend Server
FastAPI application serving all API endpoints.
"""

import os
import uuid
import logging
import shutil
from pathlib import Path
from typing import List, Optional
from datetime import datetime

from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Initialize DB
from models.database import init_db, Document, AssessmentSession, Question, UserAnswer, ChatMessage, Flashcard
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine

SYNC_DB_URL = f"sqlite:///{os.getenv('SQLITE_DB_PATH', './fenwick.db')}"
engine = init_db()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="Fenwick API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Pydantic Schemas ────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    document_id: str
    session_name: str
    question_type: str = "mixed"    # mcq | short_answer | true_false | mixed
    difficulty: str = "medium"       # easy | medium | hard
    question_count: int = 5
    topic_hint: str = ""


class AnswerSubmit(BaseModel):
    question_id: str
    user_answer: str


class ChatRequest(BaseModel):
    document_id: str
    message: str
    chat_history: List[dict] = []


class SubjectUpdate(BaseModel):
    subject: str


class OllamaModelSet(BaseModel):
    llm_model: str
    embed_model: str


# ─── Background Task: Process Document ───────────────────────────────────────

def process_document_background(doc_id: str, file_path: str, file_type: str):
    """Extract text, chunk it, embed it, update DB status."""
    db = SessionLocal()
    try:
        from extractors import extract_document
        from rag import chunk_text, embed_chunks

        logger.info(f"Processing document {doc_id}...")
        result = extract_document(file_path, file_type)
        chunks = chunk_text(result.text, document_id=doc_id, metadata=result.metadata)
        chunk_count = embed_chunks(chunks, document_id=doc_id)

        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = "ready"
            doc.page_count = result.page_count
            doc.chunk_count = chunk_count
            doc.updated_at = datetime.utcnow()
            db.commit()
        logger.info(f"Document {doc_id} processed: {chunk_count} chunks")

    except Exception as e:
        logger.error(f"Document processing failed for {doc_id}: {e}")
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = "error"
            doc.error_message = str(e)
            db.commit()
    finally:
        db.close()


# ─── Health & Status ─────────────────────────────────────────────────────────

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "Fenwick API"}


@app.get("/api/ollama/status")
def ollama_status():
    import httpx
    try:
        r = httpx.get(f"{os.getenv('OLLAMA_BASE_URL', 'http://127.0.0.1:11434')}/api/tags", timeout=5)
        models = [m["name"] for m in r.json().get("models", [])]
        return {"connected": True, "models": models}
    except Exception as e:
        return {"connected": False, "models": [], "error": str(e)}


@app.post("/api/ollama/settings")
def set_ollama_models(body: OllamaModelSet):
    os.environ["DEFAULT_LLM_MODEL"] = body.llm_model
    os.environ["DEFAULT_EMBED_MODEL"] = body.embed_model
    return {"message": "Models updated", "llm": body.llm_model, "embed": body.embed_model}


# ─── Documents ───────────────────────────────────────────────────────────────

ALLOWED_EXTENSIONS = {"pdf", "docx", "doc", "txt", "md", "png", "jpg", "jpeg", "webp", "bmp", "tiff", "epub"}

@app.post("/api/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    subject: str = Form("General")
):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type '.{ext}' is not supported.")

    max_size = int(os.getenv("MAX_UPLOAD_SIZE_MB", 50)) * 1024 * 1024
    content = await file.read()
    if len(content) > max_size:
        raise HTTPException(400, f"File exceeds maximum size of {os.getenv('MAX_UPLOAD_SIZE_MB', 50)}MB.")

    doc_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{doc_id}.{ext}"
    with open(save_path, "wb") as f:
        f.write(content)

    db = SessionLocal()
    try:
        doc = Document(
            id=doc_id,
            filename=str(save_path),
            original_name=file.filename,
            file_type=ext,
            file_size=len(content),
            subject=subject,
            status="processing"
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        doc_dict = {
            "id": doc.id, "original_name": doc.original_name,
            "file_type": doc.file_type, "file_size": doc.file_size,
            "subject": doc.subject, "status": doc.status,
            "created_at": doc.created_at.isoformat()
        }
    finally:
        db.close()

    background_tasks.add_task(process_document_background, doc_id, str(save_path), ext)
    return {"document": doc_dict, "message": "Upload successful. Processing started."}


@app.get("/api/documents")
def list_documents():
    db = SessionLocal()
    try:
        docs = db.query(Document).order_by(Document.created_at.desc()).all()
        return [
            {
                "id": d.id, "original_name": d.original_name,
                "file_type": d.file_type, "file_size": d.file_size,
                "subject": d.subject, "status": d.status,
                "page_count": d.page_count, "chunk_count": d.chunk_count,
                "error_message": d.error_message,
                "created_at": d.created_at.isoformat()
            }
            for d in docs
        ]
    finally:
        db.close()


@app.patch("/api/documents/{doc_id}/subject")
def update_document_subject(doc_id: str, body: SubjectUpdate):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        new_subj = body.subject.strip()
        if not new_subj:
            new_subj = "General"
        doc.subject = new_subj
        db.commit()
        return {"message": "Subject updated successfully", "subject": doc.subject}
    finally:
        db.close()


@app.get("/api/documents/{doc_id}")
def get_document(doc_id: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        return {
            "id": doc.id, "original_name": doc.original_name,
            "file_type": doc.file_type, "file_size": doc.file_size,
            "subject": doc.subject, "status": doc.status,
            "page_count": doc.page_count, "chunk_count": doc.chunk_count,
            "error_message": doc.error_message,
            "created_at": doc.created_at.isoformat()
        }
    finally:
        db.close()


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        # Delete file
        try:
            if os.path.exists(doc.filename):
                os.remove(doc.filename)
        except Exception as e:
            logger.warning(f"Could not delete physical file for {doc_id}: {e}")
        # Delete embeddings
        from rag import delete_document_embeddings
        delete_document_embeddings(doc_id)
        db.delete(doc)
        db.commit()
        return {"message": "Document deleted successfully"}
    finally:
        db.close()


# ─── Assessment Sessions ──────────────────────────────────────────────────────

@app.post("/api/sessions/stream")
def create_session_stream(body: SessionCreate):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == body.document_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        if doc.status != "ready":
            raise HTTPException(400, f"Document is not ready yet (status: {doc.status})")

        from rag.assessment_engine import stream_questions_generator
        generator = stream_questions_generator(
            document_id=body.document_id,
            question_type=body.question_type,
            difficulty=body.difficulty,
            count=body.question_count,
            topic_hint=body.topic_hint
        )

        def stream_and_save():
            import json
            full_text = ""
            for chunk in generator:
                full_text += chunk
                yield chunk
            
            # After stream finishes, parse and save to DB
            questions_data = []
            for line in full_text.split('\\n'):
                line = line.strip()
                if not line:
                    continue
                try:
                    q = json.loads(line)
                    if not q.get("question_text") or not q.get("correct_answer"):
                        continue
                        
                    q_type = q.get("question_type", "short_answer")
                    correct = str(q.get("correct_answer")).strip()
                    
                    if correct.lower() in ["true", "false"]:
                        q_type = "true_false"
                        correct = "True" if correct.lower() == "true" else "False"

                    questions_data.append({
                        "question_text": q["question_text"],
                        "question_type": q_type,
                        "options": q.get("options"),
                        "correct_answer": correct,
                        "explanation": q.get("explanation", ""),
                        "difficulty": q.get("difficulty", body.difficulty)
                    })
                except json.JSONDecodeError as e:
                    logger.error(f"Failed to parse streamed line: {line} - {e}")
                    pass

            db_session = SessionLocal()
            try:
                session = AssessmentSession(
                    document_id=body.document_id,
                    session_name=body.session_name,
                    question_type=body.question_type,
                    difficulty=body.difficulty,
                    question_count=len(questions_data),
                    total_questions=len(questions_data)
                )
                db_session.add(session)
                db_session.flush()

                for i, qd in enumerate(questions_data):
                    q = Question(
                        session_id=session.id,
                        question_text=qd["question_text"],
                        question_type=qd["question_type"],
                        options=json.dumps(qd["options"]) if qd.get("options") else None,
                        correct_answer=qd["correct_answer"],
                        explanation=qd.get("explanation", ""),
                        difficulty=qd.get("difficulty", body.difficulty),
                        order_index=i
                    )
                    db_session.add(q)

                db_session.commit()
                db_session.refresh(session)
                
                # Signal completion and redirect target
                yield f"\\n\\n__SESSION_ID__{session.id}__END__"
            except Exception as e:
                logger.error(f"Failed to save session: {e}")
            finally:
                db_session.close()

        return StreamingResponse(stream_and_save(), media_type="text/plain")

    except HTTPException:
        db.close()
        raise
    except Exception as e:
        db.close()
        logger.error(f"Session stream failed: {e}")
        raise HTTPException(500, f"Failed to generate questions: {str(e)}")


@app.get("/api/sessions/{session_id}")
def get_session(session_id: str):
    import json
    db = SessionLocal()
    try:
        session = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
        if not session:
            raise HTTPException(404, "Session not found")

        questions = []
        for q in sorted(session.questions, key=lambda x: x.order_index):
            answered = q.answer is not None
            
            q_type = q.question_type
            correct = q.correct_answer.strip() if q.correct_answer else ""
            if correct.lower() in ["true", "false"]:
                q_type = "true_false"
                correct = "True" if correct.lower() == "true" else "False"

            questions.append({
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q_type,
                "options": json.loads(q.options) if q.options else None,
                "difficulty": q.difficulty,
                "order_index": q.order_index,
                "answered": answered,
                "is_correct": q.answer.is_correct if answered else None,
                "score": q.answer.score if answered else None,
                "user_answer": q.answer.user_answer if answered else None,
                "feedback": q.answer.feedback if answered else None,
                # Only reveal correct answer if answered
                "correct_answer": correct if answered else None,
                "explanation": q.explanation if answered else None,
            })

        return {
            "id": session.id,
            "session_name": session.session_name,
            "document_id": session.document_id,
            "difficulty": session.difficulty,
            "question_type": session.question_type,
            "total_questions": session.total_questions,
            "answered_questions": session.answered_questions,
            "score": session.score,
            "completed": session.completed,
            "created_at": session.created_at.isoformat(),
            "completed_at": session.completed_at.isoformat() if session.completed_at else None,
            "questions": questions
        }
    finally:
        db.close()


@app.post("/api/sessions/{session_id}/answer")
def submit_answer(session_id: str, body: AnswerSubmit):
    import json
    db = SessionLocal()
    try:
        session = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
        if not session:
            raise HTTPException(404, "Session not found")
        if session.completed:
            raise HTTPException(400, "This session is already completed.")

        question = db.query(Question).filter(
            Question.id == body.question_id,
            Question.session_id == session_id
        ).first()
        if not question:
            raise HTTPException(404, "Question not found")
        if question.answer:
            raise HTTPException(400, "This question has already been answered.")

        from rag.assessment_engine import evaluate_answer
        options = json.loads(question.options) if question.options else None
        result = evaluate_answer(
            question_text=question.question_text,
            question_type=question.question_type,
            correct_answer=question.correct_answer,
            user_answer=body.user_answer,
            explanation=question.explanation,
            options=options
        )

        answer = UserAnswer(
            question_id=question.id,
            user_answer=body.user_answer,
            is_correct=result["is_correct"],
            score=result["score"],
            feedback=result["feedback"]
        )
        db.add(answer)
        db.flush()

        session.answered_questions += 1

        # Check if session is complete
        if session.answered_questions >= session.total_questions:
            all_answers = db.query(UserAnswer).join(Question).filter(
                Question.session_id == session_id
            ).all()
            total_score = sum(a.score for a in all_answers) / len(all_answers) * 100
            session.score = round(total_score, 1)
            session.completed = True
            session.completed_at = datetime.utcnow()

        db.commit()

        return {
            "is_correct": result["is_correct"],
            "score": result["score"],
            "feedback": result["feedback"],
            "correct_answer": question.correct_answer,
            "explanation": question.explanation,
            "session_completed": session.completed,
            "session_score": session.score
        }
    finally:
        db.close()


@app.get("/api/sessions")
def list_sessions(document_id: Optional[str] = None):
    db = SessionLocal()
    try:
        query = db.query(AssessmentSession)
        if document_id:
            query = query.filter(AssessmentSession.document_id == document_id)
        sessions = query.order_by(AssessmentSession.created_at.desc()).all()
        return [
            {
                "id": s.id,
                "session_name": s.session_name,
                "document_id": s.document_id,
                "difficulty": s.difficulty,
                "question_type": s.question_type,
                "total_questions": s.total_questions,
                "answered_questions": s.answered_questions,
                "score": s.score,
                "completed": s.completed,
                "created_at": s.created_at.isoformat(),
                "completed_at": s.completed_at.isoformat() if s.completed_at else None
            }
            for s in sessions
        ]
    finally:
        db.close()


@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    db = SessionLocal()
    try:
        session = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
        if not session:
            raise HTTPException(404, "Session not found")
        db.delete(session)
        db.commit()
        return {"message": "Session deleted"}
    finally:
        db.close()


# ─── Chat ─────────────────────────────────────────────────────────────────────

@app.post("/api/chat")
def chat(body: ChatRequest):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == body.document_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        if doc.status != "ready":
            raise HTTPException(400, "Document is still processing.")

        from rag.assessment_engine import chat_with_document
        reply = chat_with_document(
            document_id=body.document_id,
            user_message=body.message,
            chat_history=body.chat_history
        )

        # Persist messages
        user_msg = ChatMessage(document_id=body.document_id, role="user", content=body.message)
        ai_msg = ChatMessage(document_id=body.document_id, role="assistant", content=reply)
        db.add(user_msg)
        db.add(ai_msg)
        db.commit()

        return {"reply": reply}
    finally:
        db.close()


@app.get("/api/chat/{document_id}/history")
def get_chat_history(document_id: str, limit: int = 50):
    db = SessionLocal()
    try:
        messages = db.query(ChatMessage).filter(
            ChatMessage.document_id == document_id
        ).order_by(ChatMessage.created_at.desc()).limit(limit).all()
        return [
            {"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()}
            for m in reversed(messages)
        ]
    finally:
        db.close()

@app.delete("/api/chat/{document_id}/history")
def clear_chat_history(document_id: str):
    db = SessionLocal()
    try:
        deleted = db.query(ChatMessage).filter(
            ChatMessage.document_id == document_id
        ).delete()
        db.commit()
        return {"message": "Chat history cleared", "deleted_count": deleted}
    finally:
        db.close()


@app.get("/api/documents/{doc_id}/flashcards")
def get_flashcards(doc_id: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise HTTPException(404, "Document not found")
        if doc.status != "ready":
            raise HTTPException(400, "Document is still processing.")

        # Check if flashcards are already generated for this document
        cards = db.query(Flashcard).filter(Flashcard.document_id == doc_id).all()
        if cards:
            return [
                {"id": c.id, "document_id": c.document_id, "front": c.front, "back": c.back}
                for c in cards
            ]

        # Generate new flashcards (limited to 5 for speed on CPU hardware)
        from rag.assessment_engine import generate_flashcards
        generated_cards = generate_flashcards(doc_id, count=5)

        # Save to DB
        db_cards = []
        for c in generated_cards:
            # Skip empty or malformed outputs
            if not c.get("front") or not c.get("back"):
                continue
            db_c = Flashcard(
                document_id=doc_id,
                front=c.get("front", "").strip(),
                back=c.get("back", "").strip()
            )
            db.add(db_c)
            db_cards.append(db_c)
        db.commit()

        # Refetch from DB to make sure we return generated card ids
        cards = db.query(Flashcard).filter(Flashcard.document_id == doc_id).all()
        return [
            {"id": c.id, "document_id": c.document_id, "front": c.front, "back": c.back}
            for c in cards
        ]
    finally:
        db.close()


# ─── Stats ────────────────────────────────────────────────────────────────────

@app.get("/api/stats")
def get_stats():
    db = SessionLocal()
    try:
        total_docs = db.query(Document).count()
        ready_docs = db.query(Document).filter(Document.status == "ready").count()
        total_sessions = db.query(AssessmentSession).count()
        completed_sessions = db.query(AssessmentSession).filter(AssessmentSession.completed == True).count()

        scores = [
            s.score for s in db.query(AssessmentSession)
            .filter(AssessmentSession.completed == True, AssessmentSession.score != None).all()
        ]
        avg_score = round(sum(scores) / len(scores), 1) if scores else None

        # Calculate subject averages
        sessions_data = (
            db.query(AssessmentSession.score, Document.subject)
            .join(Document, AssessmentSession.document_id == Document.id)
            .filter(AssessmentSession.completed == True, AssessmentSession.score != None)
            .all()
        )

        subject_totals = {}
        for score, subject in sessions_data:
            subj = subject or "General"
            if subj not in subject_totals:
                subject_totals[subj] = []
            subject_totals[subj].append(score)

        subject_averages = {
            subj: round(sum(scores_list) / len(scores_list), 1)
            for subj, scores_list in subject_totals.items()
        }

        return {
            "total_documents": total_docs,
            "ready_documents": ready_docs,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "average_score": avg_score,
            "subject_averages": subject_averages
        }
    finally:
        db.close()

# ─── Serve Frontend (production build) ────────────────────────────────────
frontend_dist = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=frontend_dist / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        # Let API routes pass through untouched
        if full_path.startswith("api/"):
            raise HTTPException(404, "Not found")
        file_path = frontend_dist / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")
    
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
