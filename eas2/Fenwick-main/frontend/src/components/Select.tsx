import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'reicon-react'
import clsx from 'clsx'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  onChange: (val: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  className?: string
  icon?: React.ReactNode
}

export default function Select({ 
  value, 
  onChange, 
  options, 
  placeholder = 'Select...', 
  disabled, 
  className, 
  icon 
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = options.find(o => o.value === value)

  return (
    <div ref={containerRef} className={clsx("relative", className)}>
      <div 
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={clsx(
          "flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border bg-canvas cursor-pointer select-none transition-all duration-200",
          disabled ? "opacity-50 cursor-not-allowed border-border/40" : "hover:bg-foreground/5 border-border/60 hover:border-primary/40",
          isOpen && "ring-4 ring-primary/10 border-primary/50 bg-foreground/5"
        )}
      >
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {icon && <span className="text-foreground/50 shrink-0 flex items-center">{icon}</span>}
          <span className={clsx("truncate text-sm font-semibold", !selectedOption && "text-foreground/50")}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown size={14} className={clsx("text-foreground/40 transition-transform duration-200 shrink-0", isOpen && "rotate-180")} />
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.98 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute top-full left-0 right-0 z-50 mt-2 p-1.5 bg-canvas border border-border/60 rounded-xl shadow-xl max-h-60 overflow-y-auto custom-scrollbar flex flex-col gap-0.5 min-w-[200px]"
          >
            <div 
              onClick={() => {
                onChange('')
                setIsOpen(false)
              }}
              className={clsx(
                "px-3 py-2.5 rounded-lg text-sm cursor-pointer transition-colors truncate",
                value === '' ? "bg-primary text-white font-semibold" : "text-foreground/50 hover:bg-foreground/5 hover:text-foreground font-medium"
              )}
            >
              {placeholder}
            </div>
            
            {options.map(option => (
              <div
                key={option.value}
                onClick={() => {
                  onChange(option.value)
                  setIsOpen(false)
                }}
                className={clsx(
                  "px-3 py-2.5 rounded-lg text-sm cursor-pointer transition-colors truncate",
                  value === option.value 
                    ? "bg-primary text-white font-semibold" 
                    : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground font-medium"
                )}
              >
                {option.label}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
