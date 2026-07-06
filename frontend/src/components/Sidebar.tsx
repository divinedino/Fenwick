import { NavLink } from 'react-router-dom'
import { LayoutDashboard, BookOpen, MessageSquare, BarChart2, Settings, Brain } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import clsx from 'clsx'

const navItems = [
  { to: '/',          label: 'Dashboard',  Icon: LayoutDashboard },
  { to: '/documents', label: 'Documents',  Icon: BookOpen },
  { to: '/assess',    label: 'Assess',     Icon: Brain },
  { to: '/chat',      label: 'Chat',       Icon: MessageSquare },
  { to: '/results',   label: 'Results',    Icon: BarChart2 },
  { to: '/settings',  label: 'Settings',   Icon: Settings },
]

export default function Sidebar() {
  const { isDark, toggleTheme } = useTheme()

  return (
    <aside className="fixed left-0 top-0 h-full w-16 lg:w-56 flex flex-col
      bg-white border-r border-slate-100
      dark:bg-surface-dark-card dark:border-surface-dark-border
      transition-all duration-200 z-50">

      {/* Logo */}
      <div className="flex items-center gap-3 px-3 lg:px-4 py-5 border-b border-slate-100 dark:border-surface-dark-border">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fenwick-500 to-fenwick-700 flex items-center justify-center shadow-glow flex-shrink-0">
          <Brain size={18} className="text-white" />
        </div>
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
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-2 lg:px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
              isActive
                ? 'bg-fenwick-600 text-white shadow-glow'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            )}
          >
            <Icon size={18} className="flex-shrink-0" />
            <span className="hidden lg:block">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Theme toggle */}
      <div className="p-2 lg:px-3 border-t border-slate-100 dark:border-surface-dark-border">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-2 lg:px-3 py-2.5 rounded-xl text-sm font-medium
            text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800
            transition-all duration-150"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <span className="text-base flex-shrink-0">{isDark ? '☀️' : '🌙'}</span>
          <span className="hidden lg:block">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>
    </aside>
  )
}
