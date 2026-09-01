"""
SQLAlchemy database models for Fenwick.
Tracks documents, sessions, questions, and user answers.
"""

from sqlalchemy import (
    Column, String, Integer, Float, Boolean,
    DateTime, Text, ForeignKey, create_engine
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker
from datetime import datetime
import uuid
import os

DATABASE_URL = f"sqlite+aiosqlite:///{os.getenv('SQLITE_DB_PATH', './fenwick.db')}"
SYNC_DATABASE_URL = f"sqlite:///{os.getenv('SQLITE_DB_PATH', './fenwick.db')}"

Base = declarative_base()


def generate_id():
    return str(uuid.uuid4())


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=generate_id)
    filename = Column(String, nullable=False)
    original_name = Column(String, nullable=False)
    file_type = Column(String, nullable=False)   # pdf, docx, txt, image, epub
    file_size = Column(Integer, nullable=False)
    page_count = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    subject = Column(String, default="General")
    status = Column(String, default="processing")  # processing | ready | error
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    sessions = relationship("AssessmentSession", back_populates="document", cascade="all, delete-orphan")


class AssessmentSession(Base):
    __tablename__ = "assessment_sessions"

    id = Column(String, primary_key=True, default=generate_id)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    session_name = Column(String, nullable=False)
    question_type = Column(String, default="mixed")   # mcq | short_answer | true_false | mixed
    difficulty = Column(String, default="medium")      # easy | medium | hard
    question_count = Column(Integer, default=5)
    score = Column(Float, nullable=True)
    total_questions = Column(Integer, default=0)
    answered_questions = Column(Integer, default=0)
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    document = relationship("Document", back_populates="sessions")
    questions = relationship("Question", back_populates="session", cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id = Column(String, primary_key=True, default=generate_id)
    session_id = Column(String, ForeignKey("assessment_sessions.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    question_type = Column(String, nullable=False)   # mcq | short_answer | true_false
    options = Column(Text, nullable=True)             # JSON string for MCQ options
    correct_answer = Column(Text, nullable=False)
    explanation = Column(Text, nullable=True)
    source_chunk = Column(Text, nullable=True)        # The document chunk it came from
    difficulty = Column(String, default="medium")
    order_index = Column(Integer, default=0)

    session = relationship("AssessmentSession", back_populates="questions")
    answer = relationship("UserAnswer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class UserAnswer(Base):
    __tablename__ = "user_answers"

    id = Column(String, primary_key=True, default=generate_id)
    question_id = Column(String, ForeignKey("questions.id"), nullable=False)
    user_answer = Column(Text, nullable=False)
    is_correct = Column(Boolean, nullable=True)
    score = Column(Float, default=0.0)       # 0.0 to 1.0
    feedback = Column(Text, nullable=True)   # AI feedback on the answer
    answered_at = Column(DateTime, default=datetime.utcnow)

    question = relationship("Question", back_populates="answer")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, default=generate_id)
    document_id = Column(String, ForeignKey("documents.id"), nullable=True)
    role = Column(String, nullable=False)   # user | assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Flashcard(Base):
    __tablename__ = "flashcards"

    id = Column(String, primary_key=True, default=generate_id)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    front = Column(String, nullable=False)
    back = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


def init_db():
    """Create all tables synchronously on startup."""
    engine = create_engine(SYNC_DATABASE_URL, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    return engine
