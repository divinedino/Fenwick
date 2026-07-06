"""
Fenwick Embedder
Manages ChromaDB vector store and document embedding via Ollama.
"""

import os
import logging
from typing import List, Optional
from langchain_ollama import OllamaEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_core.documents import Document as LCDocument

from .chunker import TextChunk

logger = logging.getLogger(__name__)

CHROMA_PATH = os.getenv("CHROMA_DB_PATH", "./chroma_db")
EMBED_MODEL = os.getenv("DEFAULT_EMBED_MODEL", "nomic-embed-text")
OLLAMA_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")


def get_embeddings():
    return OllamaEmbeddings(
        model=EMBED_MODEL,
        base_url=OLLAMA_URL
    )


def get_vectorstore(collection_name: str = "fenwick"):
    return Chroma(
        collection_name=collection_name,
        embedding_function=get_embeddings(),
        persist_directory=CHROMA_PATH
    )


def embed_chunks(chunks: List[TextChunk], document_id: str) -> int:
    """Embed text chunks and store in ChromaDB. Returns number of chunks stored."""
    if not chunks:
        return 0

    vectorstore = get_vectorstore()
    docs = [
        LCDocument(
            page_content=chunk.text,
            metadata={
                "document_id": document_id,
                "chunk_index": chunk.chunk_index,
                **chunk.metadata
            }
        )
        for chunk in chunks
    ]

    vectorstore.add_documents(docs)
    logger.info(f"Embedded {len(docs)} chunks for document {document_id}")
    return len(docs)


def similarity_search(
    query: str,
    document_id: Optional[str] = None,
    k: int = 5
) -> List[LCDocument]:
    """Retrieve top-k relevant chunks for a query."""
    vectorstore = get_vectorstore()
    filter_dict = {"document_id": document_id} if document_id else None

    results = vectorstore.similarity_search(
        query,
        k=k,
        filter=filter_dict
    )
    return results


def delete_document_embeddings(document_id: str):
    """Remove all embeddings for a given document."""
    try:
        vectorstore = get_vectorstore()
        collection = vectorstore._collection
        collection.delete(where={"document_id": document_id})
        logger.info(f"Deleted embeddings for document {document_id}")
    except Exception as e:
        logger.error(f"Failed to delete embeddings for {document_id}: {e}")
