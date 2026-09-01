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


def _ocr_pixmap(pix_data, width, height, alpha):
    """Worker function to run OCR on a pixmap dictionary representing an image."""
    try:
        import pytesseract
        from PIL import Image
        import os
        
        mode = "RGBA" if alpha else "RGB"
        img = Image.frombytes(mode, (width, height), pix_data)
        
        tesseract_exe = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
        if os.path.exists(tesseract_exe):
            pytesseract.pytesseract.tesseract_cmd = tesseract_exe
            
        return pytesseract.image_to_string(img)
    except ImportError:
        logger.warning("pytesseract not available, skipping OCR for PDF page")
        return ""
    except Exception as e:
        logger.error(f"OCR failed for a PDF page: {e}")
        return ""


def extract_pdf(file_path: str) -> ExtractionResult:
    """Extract text from PDF using PyMuPDF, with fallback to OCR for scanned pages."""
    try:
        import fitz  # PyMuPDF
        import concurrent.futures

        doc = fitz.open(file_path)
        pages_text = [None] * len(doc)
        ocr_tasks = []

        for i, page in enumerate(doc):
            text = page.get_text().strip()
            # If text is extremely sparse, it's likely a scanned page
            if len(text) < 50:
                # Render to image at 300 DPI
                pix = page.get_pixmap(dpi=300)
                pix_data = pix.samples
                ocr_tasks.append((i, pix_data, pix.width, pix.height, pix.alpha))
            else:
                pages_text[i] = text

        # Process OCR tasks in parallel
        if ocr_tasks:
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
                futures = {
                    executor.submit(_ocr_pixmap, task[1], task[2], task[3], task[4]): task[0]
                    for task in ocr_tasks
                }
                for future in concurrent.futures.as_completed(futures):
                    page_index = futures[future]
                    try:
                        pages_text[page_index] = future.result()
                    except Exception as exc:
                        logger.error(f"Page {page_index} OCR generated an exception: {exc}")
                        pages_text[page_index] = ""

        # Join the pages, filtering out None or empty strings
        full_text = "\n\n".join(t for t in pages_text if t)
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
