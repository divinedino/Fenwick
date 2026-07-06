# Fenwick — Offline AI Assessment Chatbot

> An intelligent, fully offline assessment chatbot. Upload your study materials, get quizzed by AI, and track your progress. No internet required.

## Features

- **Document Upload** — PDF, DOCX, TXT, EPUB, PNG, JPG, and more
- **AI Question Generation** — Multiple choice, short answer, true/false, or mixed
- **Answer Evaluation** — Instant feedback with explanations
- **Chat with Docs** — Ask anything about your uploaded material
- **Progress Tracking** — View scores and session history
- **Dark / Light Mode** — Full theme toggle
- **100% Offline** — Powered by Ollama, nothing leaves your machine

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Tailwind CSS |
| Backend | Python FastAPI |
| AI Inference | Ollama (local LLMs) |
| RAG Pipeline | LangChain + ChromaDB |
| Document Parsing | PyMuPDF, python-docx, Pillow + Tesseract |
| Database | SQLite (via SQLAlchemy) |

## Prerequisites

- Python 3.10+
- Node.js 18+
- [Ollama](https://ollama.com) installed and running

## Quick Start

### 1. Run Setup (first time only)
```
setup.bat
```
This installs all Python and Node.js dependencies and pulls the recommended Ollama models.

### 2. Launch Fenwick
```
start.bat
```
Opens the backend at `http://localhost:8000` and frontend at `http://localhost:3000`.

### Manual Setup

**Backend:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python server.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Ollama models:**
```bash
ollama pull llama3.2:3b
ollama pull nomic-embed-text
```

## Project Structure

```
Fenwick/
├── backend/
│   ├── extractors/          # Document text extraction
│   ├── models/              # SQLAlchemy DB models
│   ├── rag/
│   │   ├── assessment_engine.py   # Question generation & evaluation
│   │   ├── chunker.py             # Text chunking
│   │   └── embedder.py            # ChromaDB vector storage
│   ├── server.py            # FastAPI application
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared UI components
│   │   ├── context/         # Theme context
│   │   ├── pages/           # Route pages
│   │   ├── types/           # TypeScript types
│   │   └── utils/           # API client & helpers
│   └── package.json
├── setup.bat                # First-time setup
├── start.bat                # Launch both servers
└── README.md
```

## How It Works

1. **Upload** a document (PDF, DOCX, image, etc.)
2. Fenwick extracts text, chunks it, and embeds it in ChromaDB
3. **Start Assessment** — pick question type, difficulty, count
4. Fenwick queries relevant chunks and uses Ollama to generate questions
5. Answer each question — MCQ and T/F are auto-graded, short answers are AI-evaluated
6. See your **score, feedback, and explanations** at the end
7. **Chat mode** lets you ask free-form questions about any document

## License

MIT
