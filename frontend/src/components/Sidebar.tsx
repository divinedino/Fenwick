import { NavLink } from 'react-router-dom'
import { LayoutDashboard, BookOpen, MessageSquare, BarChart2, Settings, Brain, Layers } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { motion } from 'framer-motion'
import clsx from 'clsx'

const navItems = [
  { to: '/',          label: 'Dashboard',  Icon: LayoutDashboard },
  { to: '/documents', label: 'Documents',  Icon: BookOpen },
  { to: '/assess',    label: 'Assess',     Icon: Brain },
  { to: '/chat',      label: 'Chat',       Icon: MessageSquare },
  { to: '/flashcards',label: 'Flashcards', Icon: Layers },
  { to: '/results',   label: 'Results',    Icon: BarChart2 },
  { to: '/settings',  label: 'Settings',   Icon: Settings },
]

export default function Sidebar() {
  const { isDark, toggleTheme } = useTheme()

  return (
    <aside className="fixed left-0 top-0 h-full w-16 lg:w-56 flex flex-col
      glassmorphism-sidebar transition-all duration-200 z-50">

      {/* Logo */}
      <div className="flex items-center gap-3 px-3 lg:px-4 py-5 border-b border-slate-100/50 dark:border-slate-800/40">
        <motion.div 
          whileHover={{ scale: 1.05, rotate: 10 }}
          whileTap={{ scale: 0.95 }}
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-fenwick-500 to-fenwick-700 flex items-center justify-center shadow-glow flex-shrink-0 cursor-pointer"
        >
          <Brain size={18} className="text-white" />
        </motion.div>
        <span className="hidden lg:block text-base font-bold text-slate-900 dark:text-white tracking-tight">
          Fenwick
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className="relative flex items-center gap-3 px-2 lg:px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 group"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="active-nav-indicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 bg-fenwick-600 rounded-xl -z-10 shadow-glow"
                  />
                )}
                <Icon 
                  size={18} 
                  className={clsx(
                    'flex-shrink-0 transition-transform group-hover:scale-110 duration-200 z-10',
                    isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                  )} 
                />
                <span className={clsx(
                  'hidden lg:block z-10',
                  isActive ? 'text-white font-semibold' : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                )}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Theme toggle */}
      <div className="p-2 lg:px-3 border-t border-slate-100/50 dark:border-slate-800/40">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-2 lg:px-3 py-2.5 rounded-xl text-sm font-medium
            text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800
            transition-all duration-150"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <motion.span 
            animate={{ rotate: isDark ? 180 : 0 }}
            className="text-base flex-shrink-0"
          >
            {isDark ? '☀️' : '🌙'}
          </motion.span>
          <span className="hidden lg:block">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>
    </aside>
  )
}
