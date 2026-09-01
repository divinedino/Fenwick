import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cpu as Brain, ChevronRight, Loader } from 'reicon-react'
import { listDocuments, createSession } from '../utils/api'
import type { Document, QuestionType, Difficulty } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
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
  const [streamedQuestions, setStreamedQuestions] = useState<any[]>([])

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

  const selectedDocObj = documents.find(d => d.id === selectedDoc)
  const isInvalidDoc = selectedDocObj ? selectedDocObj.chunk_count === 0 : false

  const handleCreate = async () => {
    if (!selectedDoc) return setError('Please select a document.')
    if (!sessionName.trim()) return setError('Please enter a session name.')
    setError('')
    setCreating(true)
    setStreamedQuestions([])
    
    try {
      const res = await fetch('/api/sessions/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: selectedDoc,
          session_name: sessionName.trim(),
          question_type: questionType,
          difficulty,
          question_count: questionCount,
          topic_hint: topicHint.trim()
        })
      })

      if (!res.ok) {
        throw new Error('Failed to start assessment stream.')
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No readable stream available.')
      
      const decoder = new TextDecoder()
      let textSoFar = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        textSoFar += decoder.decode(value, { stream: true })
        
        if (textSoFar.includes('__SESSION_ID__')) {
          const parts = textSoFar.split('__SESSION_ID__')
          const sessionId = parts[1].replace('__END__', '').trim()
          navigate(`/assess/${sessionId}`)
          return
        }
        
        const lines = textSoFar.split('\\n')
        const completeLines = lines.slice(0, -1) // Last line might be incomplete
        
        const parsedQuestions = completeLines.map(l => {
          if (!l.trim()) return null
          try { return JSON.parse(l) } catch { return null }
        }).filter(Boolean)
        
        setStreamedQuestions(parsedQuestions)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create assessment. Try again.')
      setCreating(false)
    }
  }

  if (loading) return <LoadingSpinner className="py-20" label="Loading documents..." />

  return (
    <div className="max-w-5xl mx-auto animate-fade-in h-[calc(100vh-4rem)] flex flex-col pb-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">New Assessment</h1>
        <p className="mt-1 text-sm text-foreground/60">
          Configure your quiz and let Fenwick generate questions from your document
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Left Column: Basic Details & Document */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="card p-5 space-y-3">
            <label className="block text-sm font-semibold text-foreground/90">
              Session Name *
            </label>
            <input
              value={sessionName}
              onChange={e => setSessionName(e.target.value)}
              placeholder="e.g. Chapter 3 Review, Midterm Prep..."
              className="input"
            />
          </div>

          <div className="card p-5 flex-1 flex flex-col min-h-0">
            <label className="block text-sm font-semibold text-foreground/90 mb-3">
              Select Document *
            </label>
            {documents.length === 0 ? (
              <p className="text-sm text-foreground/60">No ready documents. Upload and process a document first.</p>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1 max-h-[300px] lg:max-h-none">
                {documents.map(doc => (
                  <label key={doc.id} className={clsx(
                    'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all',
                    selectedDoc === doc.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  )}>
                    <input
                      type="radio"
                      name="document"
                      value={doc.id}
                      checked={selectedDoc === doc.id}
                      onChange={() => setSelectedDoc(doc.id)}
                      className="accent-primary"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{doc.original_name}</p>
                      <p className="text-xs text-foreground/60">{doc.subject} · {doc.chunk_count} chunks</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Configuration & Submit */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="card p-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-foreground/90 mb-3">
                Question Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                {questionTypes.map(({ value, label, desc }) => (
                  <button
                    key={value}
                    onClick={() => setQuestionType(value)}
                    className={clsx(
                      'p-3 rounded-lg border text-left transition-all',
                      questionType === value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    )}
                  >
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <p className="text-xs text-foreground/60 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-foreground/90">Difficulty</label>
                <div className="flex gap-2">
                  {difficulties.map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setDifficulty(value)}
                      className={clsx(
                        'px-4 py-2 rounded-lg text-sm font-medium border transition-all flex-1',
                        difficulty === value
                          ? 'border-primary bg-primary text-white'
                          : 'border-border text-foreground/80 hover:border-primary/50'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-foreground/90">
                  Number of Questions: {questionCount}
                </label>
                <div className="pt-2">
                  <input
                    type="range" min={3} max={15} value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                  <div className="flex justify-between text-xs text-foreground/60 mt-1">
                    <span>3</span><span>15</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <label className="block text-sm font-semibold text-foreground/90">
              Topic Focus <span className="font-normal text-foreground/60">(optional)</span>
            </label>
            <input
              value={topicHint}
              onChange={e => setTopicHint(e.target.value)}
              placeholder="e.g. photosynthesis, World War II..."
              className="input"
            />
          </div>

          {error && (
            <p className="text-sm text-danger bg-red-50 dark:bg-danger/10 px-4 py-3 rounded-lg border border-danger/20">{error}</p>
          )}

          <div className="mt-auto">
            <button
              onClick={handleCreate}
              disabled={creating || !selectedDoc || !sessionName.trim() || isInvalidDoc}
              className="btn-primary w-full justify-center py-3.5 text-base shadow-sm mb-4"
            >
              {creating ? (
                <><Loader size={18} className="animate-spin" /> Starting Stream...</>
              ) : (
                <><Brain size={18} /> {isInvalidDoc ? 'Document has no text' : 'Start Assessment'} <ChevronRight size={16} /></>
              )}
            </button>

            {creating && (
              <div className="border-t border-border/50 pt-4 animate-fade-in space-y-3">
                <h3 className="text-sm font-semibold text-foreground/80 flex items-center justify-between">
                  <span>Generating Questions...</span>
                  <span className="text-primary font-bold">{streamedQuestions.length} / {questionCount}</span>
                </h3>
                <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                  {streamedQuestions.map((q, i) => (
                    <div key={i} className="bg-canvas border border-border/50 rounded-lg p-3 text-sm font-medium animate-fade-in shadow-sm">
                      <span className="text-primary/70 mr-2">{i + 1}.</span>
                      {q.question_text}
                    </div>
                  ))}
                  {streamedQuestions.length < questionCount && (
                    <div className="bg-canvas/50 border border-border/30 border-dashed rounded-lg p-3 text-sm font-medium text-foreground/50 flex items-center gap-2">
                      <Loader size={14} className="animate-spin" /> Thinking...
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
