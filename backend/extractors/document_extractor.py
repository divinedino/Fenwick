"""
Fenwick Document Extractor
Handles PDF, DOCX, TXT, images (OCR), and EPUB extraction.
"""

import os
import io
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


class ExtractionResult:
    def __init__(self, text: str, page_count: int, metadata: dict):
        self.text = text
        self.page_count = page_count
        self.metadata = metadata


def extract_pdf(file_path: str) -> ExtractionResult:
    """Extract text from PDF using PyMuPDF."""
    try:
        import fitz  # PyMuPDF
        doc = fitz.open(file_path)
        pages = []
        for page in doc:
            pages.append(page.get_text())
        full_text = "\n\n".join(pages)
        page_count = len(doc)
        doc.close()
        return ExtractionResult(
            text=full_text,
            page_count=page_count,
            metadata={"source": file_path, "type": "pdf"}
        )
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise


def extract_docx(file_path: str) -> ExtractionResult:
    """Extract text from DOCX using python-docx."""
    try:
        from docx import Document
        doc = Document(file_path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        # Also extract text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        paragraphs.append(cell.text.strip())
        full_text = "\n\n".join(paragraphs)
        return ExtractionResult(
            text=full_text,
            page_count=len(doc.paragraphs) // 30 + 1,  # rough estimate
            metadata={"source": file_path, "type": "docx"}
        )
    except Exception as e:
        logger.error(f"DOCX extraction failed: {e}")
        raise


def extract_txt(file_path: str) -> ExtractionResult:
    """Extract text from plain text files."""
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
        return ExtractionResult(
            text=text,
            page_count=max(1, len(text) // 3000),
            metadata={"source": file_path, "type": "txt"}
        )
    except Exception as e:
        logger.error(f"TXT extraction failed: {e}")
        raise


def extract_image(file_path: str) -> ExtractionResult:
    """Extract text from images using Tesseract OCR."""
    try:
        import pytesseract
        from PIL import Image

        tesseract_exe = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
        if os.path.exists(tesseract_exe):
            pytesseract.pytesseract.tesseract_cmd = tesseract_exe

        img = Image.open(file_path)
        text = pytesseract.image_to_string(img)
        return ExtractionResult(
            text=text,
            page_count=1,
            metadata={"source": file_path, "type": "image"}
        )
    except ImportError:
        logger.warning("pytesseract not available, returning empty text for image")
        return ExtractionResult(
            text="[Image file — OCR not available. Install pytesseract to enable text extraction from images.]",
            page_count=1,
            metadata={"source": file_path, "type": "image"}
        )
    except Exception as e:
        logger.error(f"Image OCR failed: {e}")
        raise


def extract_epub(file_path: str) -> ExtractionResult:
    """Extract text from EPUB files."""
    try:
        import ebooklib
        from ebooklib import epub
        from html.parser import HTMLParser

        class HTMLTextExtractor(HTMLParser):
            def __init__(self):
                super().__init__()
                self.text_parts = []
            def handle_data(self, data):
                self.text_parts.append(data)
            def get_text(self):
                return " ".join(self.text_parts)

        book = epub.read_epub(file_path)
        chapters = []
        for item in book.get_items_of_type(ebooklib.ITEM_DOCUMENT):
            parser = HTMLTextExtractor()
            parser.feed(item.get_content().decode("utf-8", errors="ignore"))
            chapters.append(parser.get_text())

        full_text = "\n\n".join(chapters)
        return ExtractionResult(
            text=full_text,
            page_count=len(chapters),
            metadata={"source": file_path, "type": "epub"}
        )
    except Exception as e:
        logger.error(f"EPUB extraction failed: {e}")
        raise


def extract_document(file_path: str, file_type: str) -> ExtractionResult:
    """Route to the correct extractor based on file type."""
    extractors = {
        "pdf":  extract_pdf,
        "docx": extract_docx,
        "doc":  extract_docx,
        "txt":  extract_txt,
        "md":   extract_txt,
        "png":  extract_image,
        "jpg":  extract_image,
        "jpeg": extract_image,
        "webp": extract_image,
        "bmp":  extract_image,
        "tiff": extract_image,
        "epub": extract_epub,
    }
    extractor = extractors.get(file_type.lower())
    if not extractor:
        raise ValueError(f"Unsupported file type: {file_type}")
    return extractor(file_path)
