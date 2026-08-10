import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Brain, CheckCircle, TrendingUp, ArrowRight, Upload } from 'lucide-react'
import { getStats, listSessions } from '../utils/api'
import type { Stats, AssessmentSession } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import OllamaStatusBar from '../components/OllamaStatus'
import ScoreChart from '../components/ScoreChart'
import { motion } from 'framer-motion'

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [sessions, setSessions] = useState<AssessmentSession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getStats(), listSessions()])
      .then(([statsData, sessionsData]) => {
        setStats(statsData)
        setSessions(sessionsData)
      })
      .finally(() => setLoading(false))
  }, [])

  const cards = [
    {
      label: 'Documents',
      value: stats?.total_documents ?? 0,
      sub: `${stats?.ready_documents ?? 0} ready`,
      Icon: BookOpen,
      color: 'text-fenwick-600 bg-fenwick-100 dark:bg-fenwick-900/30',
      to: '/documents'
    },
    {
      label: 'Assessments',
      value: stats?.total_sessions ?? 0,
      sub: `${stats?.completed_sessions ?? 0} completed`,
      Icon: Brain,
      color: 'text-violet-600 bg-violet-100 dark:bg-violet-900/30',
      to: '/assess'
    },
    {
      label: 'Completed',
      value: stats?.completed_sessions ?? 0,
      sub: 'sessions finished',
      Icon: CheckCircle,
      color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30',
      to: '/results'
    },
    {
      label: 'Avg Score',
      value: stats?.average_score != null ? `${stats.average_score}%` : '—',
      sub: 'across all sessions',
      Icon: TrendingUp,
      color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',
      to: '/results'
    },
  ]

  const containerVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.05
      }
    }
  }

  const cardVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your offline AI assessment companion
          </p>
        </div>
        <OllamaStatusBar />
      </div>

      {/* Stats */}
      {loading ? (
        <LoadingSpinner className="py-12" label="Loading stats..." />
      ) : (
        <>
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {cards.map(({ label, value, sub, Icon, color, to }) => (
              <motion.div variants={cardVariants} key={label}>
                <Link to={to} className="card p-5 hover:shadow-lg transition-shadow group flex flex-col h-full">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                      <Icon size={18} />
                    </div>
                    <ArrowRight size={14} className="text-slate-300 group-hover:text-fenwick-500 transition-colors" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{sub}</p>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {/* Analytics Grid */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div className="lg:col-span-2">
              <ScoreChart sessions={sessions} />
            </div>

            {/* Subject Strengths Card */}
            <div className="card p-6 flex flex-col h-full bg-white dark:bg-[#111422] shadow-sm">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Subject Strengths</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 mb-5">Average scores grouped by subject tags</p>
                
                <div className="space-y-4">
                  {stats?.subject_averages && Object.keys(stats.subject_averages).length > 0 ? (
                    Object.entries(stats.subject_averages).map(([subject, avgScore]) => (
                      <div key={subject} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <span className="truncate max-w-[150px]">{subject}</span>
                          <span className="font-bold">{avgScore}%</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800/60 rounded-full h-2 overflow-hidden shadow-inner">
                          <div 
                            style={{ width: `${avgScore}%` }}
                            className={`h-full rounded-full transition-all duration-500 shadow-sm ${
                              avgScore >= 80 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 shadow-emerald-500/20' :
                              avgScore >= 60 ? 'bg-gradient-to-r from-amber-500 to-amber-400 shadow-amber-500/20' : 
                              'bg-gradient-to-r from-red-500 to-red-400 shadow-red-500/20'
                            }`}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-900/60 flex items-center justify-center mb-3">
                        <TrendingUp size={20} className="text-slate-400" />
                      </div>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No subject stats yet</p>
                      <p className="text-[10px] text-slate-400 mt-1 max-w-[180px] leading-relaxed">
                        Complete assessments to visualize your subject-specific strengths.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/documents" className="card p-6 hover:shadow-lg transition-all hover:border-fenwick-200 dark:hover:border-fenwick-700 group">
          <div className="w-12 h-12 rounded-2xl bg-fenwick-100 dark:bg-fenwick-900/30 flex items-center justify-center mb-4">
            <Upload size={22} className="text-fenwick-600 dark:text-fenwick-400" />
          </div>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Upload Document</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add PDFs, DOCX, images, or text files to your library
          </p>
        </Link>

        <Link to="/assess" className="card p-6 hover:shadow-lg transition-all hover:border-violet-200 dark:hover:border-violet-700 group">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center mb-4">
            <Brain size={22} className="text-violet-600 dark:text-violet-400" />
          </div>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Start Assessment</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate quiz questions from your study material
          </p>
        </Link>

        <Link to="/chat" className="card p-6 hover:shadow-lg transition-all hover:border-emerald-200 dark:hover:border-emerald-700 group">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
            <BookOpen size={22} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Chat with Doc</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask questions about any uploaded document
          </p>
        </Link>
      </div>

      {/* About */}
      <div className="card p-6 bg-gradient-to-br from-fenwick-50 to-white dark:from-fenwick-950/10 dark:to-surface-dark-card border-fenwick-100 dark:border-fenwick-900/30">
        <div className="flex items-center gap-3 mb-2">
          <Brain size={20} className="text-fenwick-600" />
          <h3 className="font-semibold text-slate-900 dark:text-white">About Fenwick</h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Fenwick is a fully offline AI assessment chatbot. Upload any study material, generate quiz questions,
          get your answers evaluated, and track your progress — all powered by local AI with no internet required.
          Your data stays on your machine.
        </p>
      </div>
    </div>
  )
}
