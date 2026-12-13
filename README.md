<div align="center">

# 🧠 Fenwick

### Offline AI Assessment Chatbot

*Upload your study materials, get quizzed by AI, and track your progress — no internet required.*

![Offline First](https://img.shields.io/badge/offline-first-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Python](https://img.shields.io/badge/python-3.10%2B-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/react-18-61DAFB?logo=react&logoColor=black)
![Ollama](https://img.shields.io/badge/powered%20by-Ollama-black)

</div>

---

## 🖼️ Preview

![Fenwick Offline AI Dashboard](assets/fenwick.png)

---

## ✨ Features

| | |
|---|---|
| 📄 **Document Upload** | PDF, DOCX, TXT, EPUB, PNG, JPG, and more |
| 🤖 **AI Question Generation** | Multiple choice, short answer, true/false, or mixed |
| ✅ **Answer Evaluation** | AI-graded feedback with explanations |
| 💬 **Chat with Docs** | Ask anything about your uploaded material |
| 📊 **Progress Tracking** | View scores and session history |
| 🌓 **Dark / Light Mode** | Full theme toggle |
| 🔒 **100% Offline** | Powered by Ollama — nothing ever leaves your machine |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 · TypeScript · Tailwind CSS |
| **Backend** | Python · FastAPI |
| **AI Inference** | Ollama (local LLMs) |
| **RAG Pipeline** | LangChain · ChromaDB |
| **Document Parsing** | PyMuPDF · python-docx · Pillow + Tesseract |
| **Database** | SQLite (via SQLAlchemy) |

---

## 📋 Prerequisites

- **Python** 3.10+
- **Node.js** 18+
- **[Ollama](https://ollama.com)** installed and running

---

## 🚀 Quick Start

### 1. Run setup *(first time only)*

```bash
setup.bat
```
Installs all Python and Node.js dependencies and pulls the recommended Ollama models.

### 2. Launch Fenwick

```bash
start.bat
```
Opens Fenwick at **http://localhost:8000**

---

## 🔧 Manual Setup

<details>
<summary><strong>Backend</strong></summary>

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python server.py
```
</details>

<details>
<summary><strong>Frontend</strong></summary>

```bash
cd frontend
npm install
npm run dev
```
</details>

<details>
<summary><strong>Ollama models</strong></summary>

```bash
ollama pull llama3.2:3b
ollama pull llama3.2:1b
ollama pull nomic-embed-text
```
</details>

---

## 📁 Project Structure

```
Fenwick/
├── backend/
│   ├── extractors/               # Document text extraction
│   ├── models/                   # SQLAlchemy DB models
│   ├── rag/
│   │   ├── assessment_engine.py  # Question generation & evaluation
│   │   ├── chunker.py            # Text chunking
│   │   └── embedder.py           # ChromaDB vector storage
│   ├── server.py                 # FastAPI application
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/           # Shared UI components
│   │   ├── context/              # Theme context
│   │   ├── pages/                # Route pages
│   │   ├── types/                # TypeScript types
│   │   └── utils/                # API client & helpers
│   └── package.json
├── setup.bat                     # First-time setup
├── start.bat                     # Launch Fenwick
└── README.md
```

---

## ⚙️ How It Works

1. **Upload** a document (PDF, DOCX, image, etc.)
2. Fenwick **extracts**, **chunks**, and **embeds** the text into ChromaDB
3. **Start an assessment** — choose question type, difficulty, and count
4. Fenwick retrieves relevant chunks and uses Ollama to **generate questions**
5. **Answer each question** — MCQ and True/False are auto-graded, short answers are AI-evaluated
6. **Review your results** — score, feedback, and explanations at the end
7. Use **Chat mode** anytime to ask free-form questions about a document

---

## 📄 License

This project is licensed under the **MIT License** — see below for details.

<details>
<summary>What that means in short</summary>

The MIT License is one of the most permissive open-source licenses. It means anyone is free to use, copy, modify, merge, publish, or distribute this project — including for commercial purposes — as long as the original copyright notice is kept. The software is provided "as is," with no warranty.
</details>

---

<div align="center">

*Built for educators and learners in low-connectivity environments.*

</div>
