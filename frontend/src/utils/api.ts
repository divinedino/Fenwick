import axios from 'axios'
import type {
  Document, AssessmentSession, ChatMessage, Stats, OllamaStatus, Flashcard
} from '../types'

const api = axios.create({
  baseURL: '/api',
  timeout: 300000, // 5 min — AI question generation can take a while on local models
})

// ─── Documents ─────────────────────────────────────────────────────────────

export const uploadDocument = async (file: File, subject: string = 'General') => {
  const form = new FormData()
  form.append('file', file)
  form.append('subject', subject)
  const { data } = await api.post('/documents/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return data
}

export const listDocuments = async (): Promise<Document[]> => {
  const { data } = await api.get('/documents')
  return data
}

export const getDocument = async (id: string): Promise<Document> => {
  const { data } = await api.get(`/documents/${id}`)
  return data
}

export const deleteDocument = async (id: string) => {
  const { data } = await api.delete(`/documents/${id}`)
  return data
}

export const updateDocumentSubject = async (document_id: string, subject: string) => {
  const { data } = await api.patch(`/documents/${document_id}/subject`, { subject })
  return data
}

// ─── Sessions ─────────────────────────────────────────────────────────────

export const createSession = async (params: {
  document_id: string
  session_name: string
  question_type: string
  difficulty: string
  question_count: number
  topic_hint?: string
}) => {
  const { data } = await api.post('/sessions', params)
  return data
}

export const getSession = async (id: string): Promise<AssessmentSession> => {
  const { data } = await api.get(`/sessions/${id}`)
  return data
}

export const listSessions = async (document_id?: string): Promise<AssessmentSession[]> => {
  const { data } = await api.get('/sessions', {
    params: document_id ? { document_id } : {}
  })
  return data
}

export const submitAnswer = async (
  session_id: string,
  question_id: string,
  user_answer: string
) => {
  const { data } = await api.post(`/sessions/${session_id}/answer`, {
    question_id,
    user_answer
  })
  return data
}

export const deleteSession = async (id: string) => {
  const { data } = await api.delete(`/sessions/${id}`)
  return data
}

// ─── Chat ─────────────────────────────────────────────────────────────────

export const sendChatMessage = async (
  document_id: string,
  message: string,
  chat_history: ChatMessage[]
) => {
  const { data } = await api.post('/chat', { document_id, message, chat_history })
  return data
}

export const getChatHistory = async (document_id: string): Promise<ChatMessage[]> => {
  const { data } = await api.get(`/chat/${document_id}/history`)
  return data
}

export const clearChatHistory = async (document_id: string) => {
  const { data } = await api.delete(`/chat/${document_id}/history`)
  return data
}

// ─── Stats & Ollama ───────────────────────────────────────────────────────

export const getStats = async (): Promise<Stats> => {
  const { data } = await api.get('/stats')
  return data
}

export const getOllamaStatus = async (): Promise<OllamaStatus> => {
  const { data } = await api.get('/ollama/status')
  return data
}

export const setOllamaModels = async (llm_model: string, embed_model: string) => {
  const { data } = await api.post('/ollama/settings', { llm_model, embed_model })
  return data
}

export const checkHealth = async () => {
  const { data } = await api.get('/health')
  return data
}

export const getFlashcards = async (document_id: string): Promise<Flashcard[]> => {
  const { data } = await api.get(`/documents/${document_id}/flashcards`)
  return data
}
