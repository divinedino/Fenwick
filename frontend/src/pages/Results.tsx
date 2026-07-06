import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy, Trash2, Eye, RotateCcw } from 'lucide-react'
import { listSessions, deleteSession } from '../utils/api'
import type { AssessmentSession } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDate, getScoreColor, getScoreBadge, getScoreLabel, getDifficultyColor } from '../utils/helpers'

export default function Results() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<AssessmentSession[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const all = await listSessions()
    setSessions(all)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session and all its answers?')) return
    await deleteSession(id)
    setSessions(prev => prev.filter(s => s.id !== id))
  }

  const completed = sessions.filter(s => s.completed)
  const inProgress = sessions.filter(s => !s.completed)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Results</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track your assessment performance over time
        </p>
      </div>

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : sessions.length === 0 ? (
        <div className="card p-16 text-center">
          <Trophy size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <p className="text-slate-500 dark:text-slate-400 mb-4">No assessments yet</p>
          <button onClick={() => navigate('/assess')} className="btn-primary">
            Start your first assessment
          </button>
        </div>
      ) : (
        <>
          {/* Summary */}
          {completed.length > 0 && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Overall Performance</h2>
              <div className="flex gap-8">
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{completed.length}</p>
                  <p className="text-xs text-slate-400">Completed</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {Math.round(completed.reduce((acc, s) => acc + (s.score ?? 0), 0) / completed.length)}%
                  </p>
                  <p className="text-xs text-slate-400">Avg Score</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {completed.filter(s => (s.score ?? 0) >= 80).length}
                  </p>
                  <p className="text-xs text-slate-400">Passed (≥80%)</p>
                </div>
              </div>
            </div>
          )}

          {/* In Progress */}
          {inProgress.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">In Progress</h2>
              {inProgress.map(s => (
                <div key={s.id} className="card p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{s.session_name}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`badge ${getDifficultyColor(s.difficulty)}`}>{s.difficulty}</span>
                      <span className="text-xs text-slate-400">
                        {s.answered_questions}/{s.total_questions} answered
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(s.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/assess/${s.id}`)} className="btn-primary text-xs py-1.5">
                      <RotateCcw size={13} /> Continue
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="btn-danger p-2 rounded-lg">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Completed</h2>
              {completed.map(s => (
                <div key={s.id} className="card p-4 flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold flex-shrink-0
                    ${(s.score ?? 0) >= 80
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                      : (s.score ?? 0) >= 60
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                    {s.score}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{s.session_name}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`badge ${getDifficultyColor(s.difficulty)}`}>{s.difficulty}</span>
                      <span className="text-xs text-slate-400">{s.total_questions} questions</span>
                      <span className="text-xs font-medium" style={{ color: 'inherit' }}>
                        {getScoreLabel(s.score ?? 0)}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(s.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/assess/${s.id}`)} className="btn-secondary text-xs py-1.5">
                      <Eye size={13} /> Review
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="btn-danger p-2 rounded-lg">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
