import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Brain, CheckCircle, TrendingUp, ArrowRight, Upload } from 'lucide-react'
import { getStats } from '../utils/api'
import type { Stats } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import OllamaStatusBar from '../components/OllamaStatus'

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getStats().then(setStats).finally(() => setLoading(false))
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(({ label, value, sub, Icon, color, to }) => (
            <Link key={label} to={to} className="card p-5 hover:shadow-lg transition-shadow group">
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
          ))}
        </div>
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
      <div className="card p-6 bg-gradient-to-br from-fenwick-50 to-white dark:from-fenwick-950/30 dark:to-surface-dark-card border-fenwick-100 dark:border-fenwick-900/30">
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
