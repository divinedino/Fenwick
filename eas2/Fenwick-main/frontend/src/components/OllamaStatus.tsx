import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'reicon-react'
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
    <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${status.connected ? 'bg-success/10 text-emerald-700 dark:bg-success/10/30 dark:text-emerald-400' : 'bg-danger/10 text-red-700 dark:bg-danger/10/30 dark:text-red-400' }`}
    >
      {status.connected
        ? <Wifi size={12} />
        : <WifiOff size={12} />
      }
      <span>{status.connected ? `Ollama (${status.models.length} models)` : 'Ollama offline'}</span>
    </div>
  )
}
