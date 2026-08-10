import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy, Trash2, Eye, RotateCcw } from 'lucide-react'
import { listSessions, deleteSession } from '../utils/api'
import type { AssessmentSession } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDate, getScoreColor, getScoreLabel, getDifficultyColor } from '../utils/helpers'
import { motion } from 'framer-motion'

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

  const listContainerVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.04
      }
    }
  }

  const listItemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assessment Results</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track and review your performance history
        </p>
      </div>

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : sessions.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card p-16 text-center"
        >
          <Trophy size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <p className="text-slate-500 dark:text-slate-400 mb-4">No assessments taken yet</p>
          <button onClick={() => navigate('/assess')} className="btn-primary">
            Start your first assessment
          </button>
        </motion.div>
      ) : (
        <>
          {/* Summary Card */}
          {completed.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-6 bg-gradient-to-br from-white to-slate-50/50 dark:from-[#131622] dark:to-[#171a2a]/60"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4">Overall Performance</h2>
              <div className="grid grid-cols-3 gap-6 text-center md:text-left">
                <div className="border-r border-slate-100 dark:border-slate-800/60 last:border-0">
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">{completed.length}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-450 mt-1">Completed</p>
                </div>
                <div className="border-r border-slate-100 dark:border-slate-800/60 last:border-0">
                  <p className="text-3xl font-extrabold text-fenwick-550 dark:text-fenwick-400">
                    {Math.round(completed.reduce((acc, s) => acc + (s.score ?? 0), 0) / completed.length)}%
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-450 mt-1">Avg Score</p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-emerald-650 dark:text-emerald-400">
                    {completed.filter(s => (s.score ?? 0) >= 80).length}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-450 mt-1">Passed (≥80%)</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* In Progress */}
          {inProgress.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-450">In Progress</h2>
              <motion.div 
                variants={listContainerVariants}
                initial="hidden"
                animate="show"
                className="space-y-3"
              >
                {inProgress.map(s => (
                  <motion.div 
                    variants={listItemVariants}
                    key={s.id} 
                    className="card p-4 flex items-center justify-between gap-4 card-interactive"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-850 dark:text-slate-100 truncate text-sm">{s.session_name}</p>
                      <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                        <span className={`badge ${getDifficultyColor(s.difficulty)}`}>{s.difficulty}</span>
                        <span className="text-xs text-slate-400">
                          {s.answered_questions}/{s.total_questions} answered
                        </span>
                        <span className="text-xs text-slate-400">{formatDate(s.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => navigate(`/assess/${s.id}`)} className="btn-primary text-xs py-2 px-4 rounded-xl">
                        <RotateCcw size={12} /> <span>Resume</span>
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="btn-danger p-2.5 rounded-xl">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-450">Completed Assessments</h2>
              <motion.div 
                variants={listContainerVariants}
                initial="hidden"
                animate="show"
                className="space-y-3"
              >
                {completed.map(s => (
                  <motion.div 
                    variants={listItemVariants}
                    key={s.id} 
                    className="card p-4 flex items-center justify-between gap-4 card-interactive"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-extrabold flex-shrink-0 shadow-sm
                        ${(s.score ?? 0) >= 80
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400'
                          : (s.score ?? 0) >= 60
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400'
                        }`}>
                        {s.score}%
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-850 dark:text-slate-100 truncate text-sm">{s.session_name}</p>
                        <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                          <span className={`badge ${getDifficultyColor(s.difficulty)}`}>{s.difficulty}</span>
                          <span className="text-xs text-slate-400">{s.total_questions} questions</span>
                          <span className={`text-xs font-semibold ${getScoreColor(s.score ?? 0)}`}>
                            {getScoreLabel(s.score ?? 0)}
                          </span>
                          <span className="text-xs text-slate-400">{formatDate(s.created_at)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => navigate(`/assess/${s.id}`)} className="btn-secondary text-xs py-2 px-4 rounded-xl">
                        <Eye size={12} /> <span>Review</span>
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="btn-danger p-2.5 rounded-xl">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
