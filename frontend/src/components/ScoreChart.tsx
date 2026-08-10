import { motion } from 'framer-motion'
import { useState, useRef, useEffect } from 'react'
import type { AssessmentSession } from '../types'
import { formatDate } from '../utils/helpers'

interface ScoreChartProps {
  sessions: AssessmentSession[]
}

export default function ScoreChart({ sessions }: ScoreChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; score: number; name: string; date: string } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Filter completed sessions with scores
  const allCompleted = sessions
    .filter(s => s.completed && s.score != null)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  // Scroll to the far right on mount or when data length changes
  // so the user immediately sees the latest assessments (e.g. S26, S25...)
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth
    }
  }, [allCompleted.length])

  if (allCompleted.length < 2) {
    return (
      <div className="card p-6 flex flex-col items-center justify-center text-center h-64 bg-[#f8fafc]/50 dark:bg-[#0c0e15]/40 border-dashed border-2">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-405 mb-1">Learning Curve Trend</p>
        <p className="text-xs text-slate-400 max-w-xs">
          Complete at least 2 assessment sessions to visualize your score trend over time.
        </p>
      </div>
    )
  }

  // Calculate dimensions dynamically to support horizontal scrolling
  const pointsCount = allCompleted.length
  const pointSpacing = 50 // Keep dots perfectly spaced at 50px so they never overlap
  const paddingLeft = 40
  const paddingRight = 30
  
  // The SVG width scales with the number of sessions, keeping a minimum width of 600px
  const svgWidth = Math.max(600, paddingLeft + paddingRight + (pointsCount - 1) * pointSpacing)
  const svgHeight = 240
  const paddingTop = 30
  const paddingBottom = 40

  const chartWidth = svgWidth - paddingLeft - paddingRight
  const chartHeight = svgHeight - paddingTop - paddingBottom

  // Generate points
  const points = allCompleted.map((d, index) => {
    const x = paddingLeft + (index / (allCompleted.length - 1)) * chartWidth
    const score = d.score ?? 0
    const y = svgHeight - paddingBottom - (score / 100) * chartHeight
    return { x, y, score, name: d.session_name, date: formatDate(d.created_at) }
  })

  // Create path D string
  const lineD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`
  }, '')

  // Create gradient area D string
  const areaD = `${lineD} L ${points[points.length - 1].x} ${svgHeight - paddingBottom} L ${points[0].x} ${svgHeight - paddingBottom} Z`

  // Grid lines
  const gridLinesY = [0, 25, 50, 75, 100]

  return (
    <div className="card p-6 relative">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Learning Curve</h3>
          <p className="text-xs text-slate-400">
            {allCompleted.length > 10
              ? `Score performance over all ${allCompleted.length} sessions (swipe/scroll horizontally to view history)`
              : "Score performance progress over history"
            }
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-fenwick-500" />
            <span>Score (%)</span>
          </div>
        </div>
      </div>

      {/* Scrollable Container Wrapper */}
      <div 
        ref={containerRef} 
        className="overflow-x-auto pb-3 pt-2 scroll-smooth"
      >
        <div style={{ width: `${svgWidth}px`, minWidth: '100%' }} className="relative overflow-visible">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto overflow-visible">
            <defs>
              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5b6af3" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#5b6af3" stopOpacity="0.00" />
              </linearGradient>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#5b6af3" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>

            {/* Y Axis Grid Lines & Labels */}
            {gridLinesY.map((val) => {
              const y = svgHeight - paddingBottom - (val / 100) * chartHeight
              return (
                <g key={val} className="opacity-40 dark:opacity-20">
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={svgWidth - paddingRight}
                    y2={y}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {val}%
                  </text>
                </g>
              )
            })}

            {/* Trend Area Gradient */}
            <motion.path
              d={areaD}
              fill="url(#chartGradient)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            />

            {/* Trend Line */}
            <motion.path
              d={lineD}
              fill="none"
              stroke="url(#lineGradient)"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
            />

            {/* Data Points */}
            {points.map((p, i) => (
              <g key={i}>
                <motion.circle
                  cx={p.x}
                  cy={p.y}
                  r="5"
                  className="fill-white stroke-fenwick-600 dark:stroke-violet-500 cursor-pointer"
                  strokeWidth="3.5"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.03 + 0.4, type: 'spring', stiffness: 300 }}
                  whileHover={{ r: 7 }}
                  onMouseEnter={() => setHoveredPoint(p)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              </g>
            ))}

            {/* X Axis Labels */}
            {points.map((p, i) => (
              <text
                key={i}
                x={p.x}
                y={svgHeight - paddingBottom + 18}
                textAnchor="middle"
                className="fill-slate-400 text-[9px] font-semibold"
              >
                S{i + 1}
              </text>
            ))}
          </svg>

          {/* Hover Tooltip */}
          {hoveredPoint && (
            <div
              className="absolute z-20 pointer-events-none p-3 bg-white dark:bg-[#151926] border border-slate-100 dark:border-slate-800 rounded-xl shadow-lg text-[11px] leading-normal"
              style={{
                left: `${(hoveredPoint.x / svgWidth) * 100}%`,
                top: `${(hoveredPoint.y / svgHeight) * 100 - 32}%`,
                transform: 'translate(-50%, -100%)',
              }}
            >
              <p className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[150px]">{hoveredPoint.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-bold text-fenwick-500">{hoveredPoint.score}%</span>
                <span className="text-slate-400 dark:text-slate-500">·</span>
                <span className="text-slate-400 dark:text-slate-500">{hoveredPoint.date.split(',')[0]}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
