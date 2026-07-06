import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { getOllamaStatus } from '../utils/api'
import type { OllamaStatus as OllamaStatusType } from '../types'

export default function OllamaStatusBar() {
  const [status, setStatus] = useState<OllamaStatusType | null>(null)

  useEffect(() => {
    const check = async () => {
      try {
        const s = await getOllamaStatus()
        setStatus(s)
      } catch {
        setStatus({ connected: false, models: [] })
      }
    }
    check()
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [])

  if (!status) return null

  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full
      ${status.connected
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
      }`}
    >
      {status.connected
        ? <Wifi size={12} />
        : <WifiOff size={12} />
      }
      <span>{status.connected ? `Ollama (${status.models.length} models)` : 'Ollama offline'}</span>
    </div>
  )
}
