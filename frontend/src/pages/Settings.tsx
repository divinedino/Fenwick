import { useEffect, useState } from 'react'
import { Settings as SettingsIcon, Wifi, WifiOff, Save } from 'lucide-react'
import { getOllamaStatus, setOllamaModels } from '../utils/api'
import type { OllamaStatus } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'

export default function Settings() {
  const { theme, toggleTheme } = useTheme()
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [llmModel, setLlmModel] = useState('llama3.2:3b')
  const [embedModel, setEmbedModel] = useState('nomic-embed-text')

  useEffect(() => {
    getOllamaStatus()
      .then(s => setOllamaStatus(s))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await setOllamaModels(llmModel, embedModel)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Configure Fenwick to your preference</p>
      </div>

      {/* Ollama Status */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <SettingsIcon size={15} /> Ollama Connection
        </h2>
        {loading ? <LoadingSpinner size="sm" /> : (
          <div className={`flex items-center gap-2 p-3 rounded-xl
            ${ollamaStatus?.connected
              ? 'bg-emerald-50 dark:bg-emerald-900/20'
              : 'bg-red-50 dark:bg-red-900/20'}`}>
            {ollamaStatus?.connected
              ? <Wifi size={16} className="text-emerald-600" />
              : <WifiOff size={16} className="text-red-600" />
            }
            <span className={`text-sm font-medium ${ollamaStatus?.connected ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
              {ollamaStatus?.connected ? 'Connected to Ollama' : 'Ollama not running'}
            </span>
          </div>
        )}
        {ollamaStatus?.connected && ollamaStatus.models.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Available Models</p>
            <div className="flex flex-wrap gap-1.5">
              {ollamaStatus.models.map(m => (
                <span key={m} className="badge-blue badge text-xs font-mono">{m}</span>
              ))}
            </div>
          </div>
        )}
        {!ollamaStatus?.connected && (
          <p className="text-xs text-slate-400">
            Make sure Ollama is running: open a terminal and run <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">ollama serve</code>
          </p>
        )}
      </div>

      {/* Model Selection */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">AI Models</h2>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Language Model (for Q&A and assessment)
          </label>
          <select
            value={llmModel}
            onChange={e => setLlmModel(e.target.value)}
            className="input"
          >
            {ollamaStatus?.models
              ?.filter(m => !m.includes('embed'))
              .map(m => <option key={m} value={m}>{m}</option>)
            }
            {(!ollamaStatus?.models?.filter(m => !m.includes('embed')).length) && (
              <option value={llmModel}>{llmModel}</option>
            )}
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Embedding Model (for document search)
          </label>
          <select
            value={embedModel}
            onChange={e => setEmbedModel(e.target.value)}
            className="input"
          >
            {ollamaStatus?.models
              ?.filter(m => m.includes('embed'))
              .map(m => <option key={m} value={m}>{m}</option>)
            }
            {(!ollamaStatus?.models?.filter(m => m.includes('embed')).length) && (
              <option value={embedModel}>{embedModel}</option>
            )}
          </select>
          <p className="text-xs text-slate-400">Recommended: <code className="font-mono">nomic-embed-text</code></p>
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary">
          <Save size={15} />
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>

      {/* Theme */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </p>
            <p className="text-xs text-slate-400">
              {theme === 'dark' ? 'Switch to a lighter interface' : 'Switch to a darker interface'}
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className={`relative w-12 h-6 rounded-full transition-colors duration-200
              ${theme === 'dark' ? 'bg-fenwick-600' : 'bg-slate-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200
              ${theme === 'dark' ? 'translate-x-6' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      {/* About */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">About Fenwick</h2>
        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <p>Version 1.0.0</p>
          <p>Offline AI Assessment Chatbot</p>
          <p>Built with React · FastAPI · Ollama · ChromaDB</p>
        </div>
      </div>
    </div>
  )
}
