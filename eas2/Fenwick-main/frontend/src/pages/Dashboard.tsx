import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Cpu as Brain, CheckCircle, TrendUp as TrendingUp, ArrowRight, Upload, Sparkles } from 'reicon-react'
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

  const containerVariants = {
    hidden: {},
    show: {
      transition: { staggerChildren: 0.05 }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  }

  if (loading) {
    return (
      <div className="h-[80vh] flex items-center justify-center">
        <LoadingSpinner label="Loading dashboard..." />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-4rem)] flex flex-col pb-6 animate-fade-in">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6 mb-6"
      >
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="mt-2 text-sm text-foreground/60 max-w-md leading-relaxed">
            Your offline AI assessment engine. Everything runs locally on your machine for complete privacy.
          </p>
        </div>
        <OllamaStatusBar />
      </motion.div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1 min-h-0"
      >
        {/* Left Column */}
        <div className="md:col-span-4 flex flex-col gap-5 min-h-0">
          
          {/* Primary Metric (Score) */}
          <motion.div variants={itemVariants} className="card p-6 flex flex-col justify-between group overflow-hidden relative shrink-0">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
              <TrendingUp size={120} />
            </div>
            <div>
              <div className="flex items-center gap-2 text-primary mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider">Average Score</span>
              </div>
              <div className="text-5xl font-light tracking-tighter text-foreground mb-1">
                {stats?.average_score != null ? `${stats.average_score}%` : '—'}
              </div>
              <p className="text-sm text-foreground/50">Across all completed sessions</p>
            </div>
            <div className="mt-8">
              <Link to="/results" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors">
                View Analytics <ArrowRight size={14} />
              </Link>
            </div>
          </motion.div>

          {/* Subject Strengths & Secondary Stats */}
          <motion.div variants={itemVariants} className="flex flex-col gap-5 flex-1 min-h-0">


            {/* Subject Strengths */}
            <div className="card p-6 flex-1 flex flex-col min-h-0">
              <h3 className="font-medium text-foreground mb-1 shrink-0">Subject Strengths</h3>
              <p className="text-xs text-foreground/50 mb-6 shrink-0">Average score per topic</p>
              
              <div className="space-y-4 flex-1 overflow-y-auto custom-scrollbar pr-2">
                {stats?.subject_averages && Object.keys(stats.subject_averages).length > 0 ? (
                  Object.entries(stats.subject_averages).map(([subject, avgScore]) => (
                    <div key={subject} className="space-y-1.5">
                      <div className="flex justify-between items-end text-xs font-medium text-foreground/80">
                        <span className="truncate max-w-[120px]">{subject}</span>
                        <span>{avgScore}%</span>
                      </div>
                      <div className="w-full bg-foreground/5 rounded-full h-1.5 overflow-hidden">
                        <div 
                          style={{ width: `${avgScore}%` }}
                          className="h-full rounded-full bg-primary"
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                    <BookOpen size={24} className="mb-3 text-foreground/40" />
                    <p className="text-sm font-medium">No data yet</p>
                    <p className="text-xs mt-1">Complete assessments to see strengths</p>
                  </div>
                )}
              </div>
              
              {stats?.subject_averages && Object.keys(stats.subject_averages).length > 4 && (
                <div className="mt-4 pt-4 border-t border-border/50 text-center shrink-0">
                  <Link to="/results" className="text-xs font-medium text-foreground/60 hover:text-primary transition-colors">
                    View all subjects
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Right Column */}
        <div className="md:col-span-8 flex flex-col gap-5 min-h-0">
          
          {/* Quick Actions (Upload & Assess) */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 gap-5 shrink-0">
            <Link to="/documents" className="card-interactive p-6 flex flex-col justify-between group">
              <div className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
                <Upload size={18} className="text-foreground/70 group-hover:text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Upload Material</h3>
                <p className="text-sm text-foreground/60 leading-relaxed">
                  Add PDFs, DOCX, images, or text files to your library for processing.
                </p>
              </div>
            </Link>
            
            <Link to="/assess" className="card-interactive p-6 flex flex-col justify-between group">
              <div className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
                <Brain size={18} className="text-foreground/70 group-hover:text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Start Assessment</h3>
                <p className="text-sm text-foreground/60 leading-relaxed">
                  Generate tailored quiz questions directly from your study material.
                </p>
              </div>
            </Link>
          </motion.div>

          {/* Progress Chart */}
          <motion.div variants={itemVariants} className="card p-6 flex-1 flex flex-col min-h-0">
            <div className="mb-4 shrink-0">
              <h3 className="font-medium text-foreground">Performance Over Time</h3>
              <p className="text-xs text-foreground/50">Your latest assessment scores</p>
            </div>
            <div className="flex-1 min-h-0 w-full relative">
              <ScoreChart sessions={sessions} />
            </div>
          </motion.div>
        </div>

      </motion.div>
    </div>
  )
}
