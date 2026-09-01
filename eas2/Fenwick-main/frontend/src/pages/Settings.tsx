import { useEffect, useState } from 'react'
import { Settings as SettingsIcon, Wifi, WifiOff, Save, Palette, Information as Info } from 'reicon-react'
import { getOllamaStatus, setOllamaModels } from '../utils/api'
import type { OllamaStatus } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { useTheme } from '../context/ThemeContext'
import Select from '../components/Select'
import clsx from 'clsx'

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
    <div className="max-w-5xl mx-auto h-[calc(100vh-4rem)] flex flex-col pb-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-foreground/60">Configure Fenwick to your preference</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* Left Column: System & Appearance */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Ollama Status */}
          <div className="card p-5 space-y-4 flex-1">
            <h2 className="text-sm font-semibold text-foreground/90 flex items-center gap-2">
              <SettingsIcon size={16} className="text-primary" /> Ollama Connection
            </h2>
            {loading ? <LoadingSpinner size="sm" /> : (
              <div className={clsx(
                'flex items-center gap-2 p-3 rounded-lg border',
                ollamaStatus?.connected 
                  ? 'bg-emerald-50/50 dark:bg-success/5 border-success/20' 
                  : 'bg-red-50/50 dark:bg-danger/5 border-danger/20'
              )}>
                {ollamaStatus?.connected
                  ? <Wifi size={16} className="text-success" />
                  : <WifiOff size={16} className="text-danger" />
                }
                <span className={clsx(
                  'text-sm font-medium',
                  ollamaStatus?.connected ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                )}>
                  {ollamaStatus?.connected ? 'Connected to Ollama' : 'Ollama not running'}
                </span>
              </div>
            )}
            {ollamaStatus?.connected && ollamaStatus.models.length > 0 && (
              <div>
                <p className="text-xs font-medium text-foreground/60 mb-2">Available Models</p>
                <div className="flex flex-wrap gap-1.5 overflow-y-auto max-h-[100px] custom-scrollbar pr-1">
                  {ollamaStatus.models.map(m => (
                    <span key={m} className="badge-blue badge text-xs font-mono">{m}</span>
                  ))}
                </div>
              </div>
            )}
            {!ollamaStatus?.connected && (
              <p className="text-xs text-foreground/60 leading-relaxed">
                Make sure Ollama is running: open a terminal and run <code className="font-mono bg-background px-1 py-0.5 rounded text-foreground/80">ollama serve</code>
              </p>
            )}
          </div>

          {/* Theme */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-foreground/90 mb-3 flex items-center gap-2">
              <Palette size={16} className="text-primary" /> Appearance
            </h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </p>
                <p className="text-xs text-foreground/60">
                  {theme === 'dark' ? 'Switch to a lighter interface' : 'Switch to a darker interface'}
                </p>
              </div>
              <button
                onClick={toggleTheme}
                className={clsx(
                  'relative w-11 h-6 rounded-full transition-colors duration-200',
                  theme === 'dark' ? 'bg-primary' : 'bg-border'
                )}
              >
                <span className={clsx(
                  'absolute top-1 left-1 w-4 h-4 rounded-full bg-canvas transition-transform duration-200 shadow-sm',
                  theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
                )} />
              </button>
            </div>
          </div>

          {/* About */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-foreground/90 mb-3 flex items-center gap-2">
              <Info size={16} className="text-primary" /> About Fenwick
            </h2>
            <div className="space-y-1 text-xs text-foreground/60 font-medium">
              <p>Version 1.0.0</p>
              <p>Offline AI Assessment Engine</p>
              <p className="pt-2 border-t border-border/50 mt-2">Built with React · FastAPI · Ollama · ChromaDB</p>
            </div>
          </div>
        </div>

        {/* Right Column: AI Models configuration */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="card p-6 flex-1 flex flex-col">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-6">
              AI Model Configuration
            </h2>

            <div className="space-y-6 flex-1">
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-foreground/90">
                  Language Model <span className="text-foreground/50 font-normal">(for Q&A and assessment)</span>
                </label>
                <Select
                  value={llmModel}
                  onChange={val => setLlmModel(val)}
                  options={(ollamaStatus?.models?.filter(m => !m.includes('embed'))?.length ? ollamaStatus.models.filter(m => !m.includes('embed')) : [llmModel]).map(m => ({ value: m, label: m }))}
                />
                <p className="text-xs text-foreground/60 leading-relaxed">
                  This model dictates the reasoning capability of Fenwick. Larger models perform better but require more RAM.
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-border/50">
                <label className="block text-sm font-semibold text-foreground/90">
                  Embedding Model <span className="text-foreground/50 font-normal">(for document search)</span>
                </label>
                <Select
                  value={embedModel}
                  onChange={val => setEmbedModel(val)}
                  options={(ollamaStatus?.models?.filter(m => m.includes('embed'))?.length ? ollamaStatus.models.filter(m => m.includes('embed')) : [embedModel]).map(m => ({ value: m, label: m }))}
                />
                <p className="text-xs text-foreground/60 leading-relaxed">
                  Required for RAG (retrieval-augmented generation). Recommended: <code className="font-mono bg-background px-1 py-0.5 rounded">nomic-embed-text</code>.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-border/50">
              <button 
                onClick={handleSave} 
                disabled={saving || saved} 
                className={clsx(
                  'w-full justify-center py-3.5 text-base shadow-sm transition-all',
                  saved ? 'bg-success text-white border-transparent' : 'btn-primary'
                )}
              >
                <Save size={18} className={saved ? 'mr-2' : ''} />
                {saving ? 'Saving preferences...' : saved ? 'Preferences Saved Successfully!' : 'Save Model Configuration'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
