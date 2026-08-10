import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, ChevronRight, Loader } from 'lucide-react'
import { listDocuments, createSession } from '../utils/api'
import type { Document, QuestionType, Difficulty } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { getDifficultyColor } from '../utils/helpers'
import clsx from 'clsx'

const questionTypes: { value: QuestionType; label: string; desc: string }[] = [
  { value: 'mixed',        label: 'Mixed',         desc: 'Variety of question types' },
  { value: 'mcq',          label: 'Multiple Choice', desc: 'Four options per question' },
  { value: 'short_answer', label: 'Short Answer',  desc: 'Written responses' },
  { value: 'true_false',   label: 'True / False',  desc: 'Binary choice questions' },
]

const difficulties: { value: Difficulty; label: string }[] = [
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' },
]

export default function Assess() {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const [selectedDoc, setSelectedDoc] = useState('')
  const [sessionName, setSessionName] = useState('')
  const [questionType, setQuestionType] = useState<QuestionType>('mixed')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [questionCount, setQuestionCount] = useState(5)
  const [topicHint, setTopicHint] = useState('')

  useEffect(() => {
    listDocuments()
      .then(docs => setDocuments(docs.filter(d => d.status === 'ready')))
      .finally(() => setLoading(false))
  }, [])

  const handleCreate = async () => {
    if (!selectedDoc) return setError('Please select a document.')
    if (!sessionName.trim()) return setError('Please enter a session name.')
    setError('')
    setCreating(true)
    try {
      const result = await createSession({
        document_id: selectedDoc,
        session_name: sessionName.trim(),
        question_type: questionType,
        difficulty,
        question_count: questionCount,
        topic_hint: topicHint.trim()
      })
      navigate(`/assess/${result.session_id}`)
    } catch (err: any) {
      // If it's a timeout, the session may have been created — redirect to results
      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        navigate('/results')
        return
      }
      setError(err.response?.data?.detail || 'Failed to create assessment. Try again.')
    } finally {
      setCreating(false)
    }
  }

  if (loading) return <LoadingSpinner className="py-20" label="Loading documents..." />

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">New Assessment</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure your quiz and let Fenwick generate questions from your document
        </p>
      </div>

      {/* Document Selection */}
      <div className="card p-5 space-y-3">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Select Document *
        </label>
        {documents.length === 0 ? (
          <p className="text-sm text-slate-400">No ready documents. Upload and process a document first.</p>
        ) : (
          <div className="space-y-2">
            {documents.map(doc => (
              <label key={doc.id} className={clsx(
                'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                selectedDoc === doc.id
                  ? 'border-fenwick-500 bg-fenwick-50 dark:bg-fenwick-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-fenwick-300'
              )}>
                <input
                  type="radio"
                  name="document"
                  value={doc.id}
                  checked={selectedDoc === doc.id}
                  onChange={() => setSelectedDoc(doc.id)}
                  className="accent-fenwick-600"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{doc.original_name}</p>
                  <p className="text-xs text-slate-400">{doc.subject} · {doc.chunk_count} chunks</p>
                </div>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Session Name */}
      <div className="card p-5 space-y-3">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Session Name *
        </label>
        <input
          value={sessionName}
          onChange={e => setSessionName(e.target.value)}
          placeholder="e.g. Chapter 3 Review, Midterm Prep..."
          className="input"
        />
      </div>

      {/* Question Type */}
      <div className="card p-5 space-y-3">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Question Type
        </label>
        <div className="grid grid-cols-2 gap-2">
          {questionTypes.map(({ value, label, desc }) => (
            <button
              key={value}
              onClick={() => setQuestionType(value)}
              className={clsx(
                'p-3 rounded-xl border text-left transition-all',
                questionType === value
                  ? 'border-fenwick-500 bg-fenwick-50 dark:bg-fenwick-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-fenwick-300'
              )}
            >
              <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
              <p className="text-xs text-slate-400">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Difficulty + Count */}
      <div className="card p-5 space-y-4">
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Difficulty</label>
          <div className="flex gap-2">
            {difficulties.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setDifficulty(value)}
                className={clsx(
                  'px-4 py-1.5 rounded-full text-sm font-medium border transition-all',
                  difficulty === value
                    ? 'border-fenwick-500 bg-fenwick-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-fenwick-300'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Number of Questions: {questionCount}
          </label>
          <input
            type="range" min={3} max={15} value={questionCount}
            onChange={e => setQuestionCount(Number(e.target.value))}
            className="w-full accent-fenwick-600"
          />
          <div className="flex justify-between text-xs text-slate-400">
            <span>3</span><span>15</span>
          </div>
        </div>
      </div>

      {/* Topic Hint (optional) */}
      <div className="card p-5 space-y-3">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
          Topic Focus <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          value={topicHint}
          onChange={e => setTopicHint(e.target.value)}
          placeholder="e.g. photosynthesis, World War II, quadratic equations..."
          className="input"
        />
        <p className="text-xs text-slate-400">Focus the questions on a specific topic within the document</p>
      </div>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 px-4 py-3 rounded-xl">{error}</p>
      )}

      <button
        onClick={handleCreate}
        disabled={creating || !selectedDoc || !sessionName.trim()}
        className="btn-primary w-full justify-center py-3 text-base"
      >
        {creating ? (
          <><Loader size={18} className="animate-spin" /> Generating questions — this may take a minute...</>
        ) : (
          <><Brain size={18} /> Start Assessment <ChevronRight size={16} /></>
        )}
      </button>
    </div>
  )
}
