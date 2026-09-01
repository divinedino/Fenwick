export interface Document {
  id: string
  original_name: string
  file_type: string
  file_size: number
  subject: string
  status: 'processing' | 'ready' | 'error'
  page_count: number
  chunk_count: number
  error_message?: string
  created_at: string
}

export interface Question {
  id: string
  question_text: string
  question_type: 'mcq' | 'short_answer' | 'true_false'
  options?: Record<string, string> | null
  difficulty: string
  order_index: number
  answered: boolean
  is_correct?: boolean | null
  score?: number | null
  user_answer?: string | null
  feedback?: string | null
  correct_answer?: string | null
  explanation?: string | null
}

export interface AssessmentSession {
  id: string
  session_name: string
  document_id: string
  difficulty: string
  question_type: string
  total_questions: number
  answered_questions: number
  score?: number | null
  completed: boolean
  created_at: string
  completed_at?: string | null
  questions?: Question[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  created_at?: string
}

export interface Stats {
  total_documents: number
  ready_documents: number
  total_sessions: number
  completed_sessions: number
  average_score?: number | null
  subject_averages?: Record<string, number>
}

export interface OllamaStatus {
  connected: boolean
  models: string[]
  error?: string
}

export interface Flashcard {
  id: string
  document_id: string
  front: string
  back: string
}

export type QuestionType = 'mcq' | 'short_answer' | 'true_false' | 'mixed'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type Theme = 'light' | 'dark'
