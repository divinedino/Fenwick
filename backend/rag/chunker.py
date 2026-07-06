"""
Fenwick Text Chunker
Splits extracted text into overlapping chunks for vector storage.
"""

from typing import List
from dataclasses import dataclass


@dataclass
class TextChunk:
    text: str
    chunk_index: int
    document_id: str
    metadata: dict


def chunk_text(
    text: str,
    document_id: str,
    chunk_size: int = 800,
    chunk_overlap: int = 150,
    metadata: dict = None
) -> List[TextChunk]:
    """
    Split text into overlapping chunks.
    Uses sentence-aware splitting to avoid cutting mid-sentence.
    """
    if not text or not text.strip():
        return []

    metadata = metadata or {}
    # Split into sentences first (simple approach)
    import re
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())

    chunks = []
    current_chunk = []
    current_length = 0
    chunk_index = 0

    for sentence in sentences:
        sentence_len = len(sentence)

        if current_length + sentence_len > chunk_size and current_chunk:
            # Save current chunk
            chunk_text_str = " ".join(current_chunk)
            chunks.append(TextChunk(
                text=chunk_text_str,
                chunk_index=chunk_index,
                document_id=document_id,
                metadata={**metadata, "chunk_index": chunk_index}
            ))
            chunk_index += 1

            # Overlap: keep last few sentences
            overlap_sentences = []
            overlap_len = 0
            for s in reversed(current_chunk):
                if overlap_len + len(s) < chunk_overlap:
                    overlap_sentences.insert(0, s)
                    overlap_len += len(s)
                else:
                    break
            current_chunk = overlap_sentences
            current_length = overlap_len

        current_chunk.append(sentence)
        current_length += sentence_len

    # Don't forget the last chunk
    if current_chunk:
        chunks.append(TextChunk(
            text=" ".join(current_chunk),
            chunk_index=chunk_index,
            document_id=document_id,
            metadata={**metadata, "chunk_index": chunk_index}
        ))

    return chunks
