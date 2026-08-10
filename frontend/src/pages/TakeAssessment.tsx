import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CheckCircle, XCircle, ChevronRight, Trophy, RotateCcw, Printer } from 'lucide-react'
import { getSession, submitAnswer } from '../utils/api'
import type { AssessmentSession, Question } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { getScoreColor, getScoreLabel, getDifficultyColor } from '../utils/helpers'
import clsx from 'clsx'
import ReactMarkdown from 'react-markdown'

export default function TakeAssessment() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const [session, setSession] = useState<AssessmentSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string>('')
  const [textAnswer, setTextAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<any>(null)

  const load = async () => {
    const s = await getSession(sessionId!)
    setSession(s)
    // Find first unanswered
    const firstUnanswered = s.questions?.findIndex(q => !q.answered) ?? 0
    setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0)
    setLoading(false)
  }

  useEffect(() => { load() }, [sessionId])

  const currentQuestion: Question | undefined = session?.questions?.[currentIndex]

  const handleSubmit = async () => {
    if (!currentQuestion || !sessionId) return
    const answer = currentQuestion.question_type === 'short_answer' ? textAnswer : selectedOption
    if (!answer.trim()) return

    setSubmitting(true)
    try {
      const result = await submitAnswer(sessionId, currentQuestion.id, answer)
      setFeedback(result)
      // Refresh session
      const updated = await getSession(sessionId)
      setSession(updated)
    } finally {
      setSubmitting(false)
    }
  }

  const handleNext = () => {
    setFeedback(null)
    setSelectedOption('')
    setTextAnswer('')
    // Find next unanswered
    const questions = session?.questions || []
    const nextUnanswered = questions.findIndex((q, i) => i > currentIndex && !q.answered)
    if (nextUnanswered >= 0) {
      setCurrentIndex(nextUnanswered)
    } else {
      // All answered — go to first or show results
      const anyUnanswered = questions.findIndex(q => !q.answered)
      if (anyUnanswered >= 0) {
        setCurrentIndex(anyUnanswered)
      }
    }
  }

  if (loading) return <LoadingSpinner className="py-20" label="Loading assessment..." />
  if (!session) return <p className="text-red-500">Session not found.</p>

  const questions = session.questions || []
  const answered = questions.filter(q => q.answered).length
  const progress = (answered / session.total_questions) * 100

  // Session completed
  if (session.completed) {
    const score = session.score ?? 0
    return (
      <div className="max-w-xl mx-auto space-y-6 animate-slide-up text-center">
        <div className="card p-10">
          <Trophy size={52} className="mx-auto text-amber-500 mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Assessment Complete!</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">{session.session_name}</p>

          <div className={`text-6xl font-bold mb-2 ${getScoreColor(score)}`}>
            {score}%
          </div>
          <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-6">
            {getScoreLabel(score)}
          </p>

          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
            {answered} of {session.total_questions} questions answered
          </p>

          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/results')} className="btn-secondary">
              <Trophy size={16} /> View Results
            </button>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer size={16} /> Export Study Sheet
            </button>
            <button onClick={() => navigate('/assess')} className="btn-secondary">
              <RotateCcw size={16} /> New Assessment
            </button>
          </div>
        </div>

        {/* Question Review */}
        <div className="space-y-3 text-left">
          <h3 className="font-semibold text-slate-700 dark:text-slate-300">Review</h3>
          {questions.map((q, i) => (
            <div key={q.id} className="card p-4">
              <div className="flex items-start gap-3">
                {q.is_correct
                  ? <CheckCircle size={18} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                  : <XCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                }
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question_text}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Your answer: <span className="font-medium">{q.user_answer}</span>
                  </p>
                  {!q.is_correct && q.correct_answer && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                      Correct: <span className="font-medium">{q.correct_answer}</span>
                    </p>
                  )}
                  {q.feedback && (
                    <p className="text-xs text-slate-400 mt-1">{q.feedback}</p>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {Math.round((q.score ?? 0) * 100)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{session.session_name}</h1>
        <div className="flex items-center gap-3 mt-2">
          <span className={`badge ${getDifficultyColor(session.difficulty)}`}>{session.difficulty}</span>
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {answered} / {session.total_questions} answered
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
        <div
          className="bg-fenwick-600 h-2 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question Navigator */}
      <div className="flex flex-wrap gap-2">
        {questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => { setCurrentIndex(i); setFeedback(null); setSelectedOption(''); setTextAnswer('') }}
            className={clsx(
              'w-9 h-9 rounded-lg text-sm font-medium transition-all border',
              i === currentIndex
                ? 'bg-fenwick-600 text-white border-fenwick-600'
                : q.answered
                  ? q.is_correct
                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800'
                    : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800'
                  : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* Current Question */}
      {currentQuestion && (
        <div className="card p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
              Q{currentIndex + 1}. {currentQuestion.question_text}
            </h2>
            <span className={`badge flex-shrink-0 ${getDifficultyColor(currentQuestion.difficulty)}`}>
              {currentQuestion.difficulty}
            </span>
          </div>

          {/* MCQ Options */}
          {currentQuestion.question_type === 'mcq' && currentQuestion.options && !currentQuestion.answered && (
            <div className="space-y-2">
              {Object.entries(currentQuestion.options).map(([key, value]) => (
                <label key={key} className={clsx(
                  'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                  selectedOption === key
                    ? 'border-fenwick-500 bg-fenwick-50 dark:bg-fenwick-950/30'
                    : 'border-slate-200 dark:border-slate-700 hover:border-fenwick-300'
                )}>
                  <input
                    type="radio"
                    name="option"
                    value={key}
                    checked={selectedOption === key}
                    onChange={() => setSelectedOption(key)}
                    className="accent-fenwick-600"
                  />
                  <span className="font-medium text-fenwick-600 dark:text-fenwick-400 w-5">{key}.</span>
                  <span className="text-sm text-slate-700 dark:text-slate-300">{value}</span>
                </label>
              ))}
            </div>
          )}

          {/* True/False */}
          {currentQuestion.question_type === 'true_false' && !currentQuestion.answered && (
            <div className="flex gap-3">
              {['True', 'False'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setSelectedOption(opt)}
                  className={clsx(
                    'flex-1 py-3 rounded-xl border font-medium transition-all',
                    selectedOption === opt
                      ? 'border-fenwick-500 bg-fenwick-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-fenwick-300'
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Short Answer */}
          {currentQuestion.question_type === 'short_answer' && !currentQuestion.answered && (
            <textarea
              value={textAnswer}
              onChange={e => setTextAnswer(e.target.value)}
              placeholder="Type your answer here..."
              rows={4}
              className="input resize-none"
            />
          )}

          {/* Already answered — show readonly answer */}
          {currentQuestion.answered && !feedback && (
            <div className={clsx(
              'p-4 rounded-xl border',
              currentQuestion.is_correct
                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800'
                : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
            )}>
              <div className="flex items-center gap-2 mb-2">
                {currentQuestion.is_correct
                  ? <CheckCircle size={16} className="text-emerald-600" />
                  : <XCircle size={16} className="text-red-600" />
                }
                <span className="text-sm font-semibold">
                  {currentQuestion.is_correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{currentQuestion.feedback}</p>
            </div>
          )}

          {/* Feedback after submission */}
          {feedback && (
            <div className={clsx(
              'p-4 rounded-xl border animate-slide-up',
              feedback.is_correct
                ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800'
                : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
            )}>
              <div className="flex items-center gap-2 mb-2">
                {feedback.is_correct
                  ? <CheckCircle size={16} className="text-emerald-600" />
                  : <XCircle size={16} className="text-red-600" />
                }
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {feedback.is_correct ? 'Correct!' : 'Incorrect'}
                  {' '}· {Math.round(feedback.score * 100)}%
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{feedback.feedback}</p>
              {feedback.session_completed && (
                <p className="text-sm font-semibold text-fenwick-600 dark:text-fenwick-400 mt-2">
                  🎉 Assessment complete! Final score: {feedback.session_score}%
                </p>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            {!currentQuestion.answered ? (
              <button
                onClick={handleSubmit}
                disabled={submitting || (!selectedOption && !textAnswer.trim())}
                className="btn-primary flex-1 justify-center"
              >
                {submitting ? <><span className="animate-spin">⟳</span> Evaluating...</> : 'Submit Answer'}
              </button>
            ) : (
              <button onClick={handleNext} className="btn-primary flex-1 justify-center">
                Next Question <ChevronRight size={16} />
              </button>
            )}
            {feedback && !currentQuestion.answered && (
              <button onClick={handleNext} className="btn-secondary">
                Next <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
