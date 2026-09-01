import { NavLink } from 'react-router-dom'
import { Layout as LayoutDashboard, BookOpen, MessageSquare, Chart2 as BarChart2, Settings, Cpu as Brain, Layers } from 'reicon-react'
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
      bg-background border-r border-border transition-all duration-200 z-50">

      {/* Logo */}
      <div className="flex items-center gap-3 px-3 lg:px-6 py-6">

        <span className="hidden lg:block text-xl font-bold tracking-tight text-foreground">
          Fenwick
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
        {navItems.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => clsx(
              "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 group",
              isActive ? "text-primary bg-primary/10" : "text-foreground/70 hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
            )}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="active-sidebar-nav"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon 
                  size={18} 
                  className={clsx(
                    'flex-shrink-0 transition-transform duration-200 z-10',
                    isActive ? 'text-primary' : 'text-foreground/50 group-hover:text-foreground/80'
                  )} 
                />
                <span className="hidden lg:block z-10">
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Theme toggle - Dropdown style text toggle */}
      <div className="p-4 lg:p-4 border-t border-border/50">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <span className="text-base flex-shrink-0 opacity-70">
            {isDark ? '⚪' : '⚫'}
          </span>
          <span className="hidden lg:block">Theme: {isDark ? 'Dark' : 'Light'}</span>
        </button>
      </div>
    </aside>
  )
}
