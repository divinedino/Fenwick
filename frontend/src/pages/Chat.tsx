import { useEffect, useRef, useState } from 'react'
import { Send, MessageSquare, Bot, User, Trash2 } from 'lucide-react'
import { listDocuments, sendChatMessage, getChatHistory, clearChatHistory } from '../utils/api'
import type { Document, ChatMessage } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import ReactMarkdown from 'react-markdown'

export default function Chat() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listDocuments()
      .then(docs => setDocuments(docs.filter(d => d.status === 'ready')))
      .finally(() => setLoadingDocs(false))
  }, [])

  useEffect(() => {
    if (selectedDoc) {
      getChatHistory(selectedDoc).then(setMessages)
    } else {
      setMessages([])
    }
  }, [selectedDoc])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = async () => {
    if (!input.trim() || !selectedDoc || loading) return
    const userMsg: ChatMessage = { role: 'user', content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const { reply } = await sendChatMessage(selectedDoc, userMsg.content, messages)
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Failed to get a response. Make sure Ollama is running and the model is loaded.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const handleClearChat = async () => {
    if (!selectedDoc || loading) return
    if (!window.confirm('Clear all chat history for this document? This cannot be undone.')) return
    try {
      await clearChatHistory(selectedDoc)
      setMessages([])
    } catch (err) {
      alert('Failed to clear chat history. Please try again.')
    }
  }

  return (
    <div className="flex flex-col h-full animate-fade-in" style={{ height: 'calc(100vh - 2rem)' }}>
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Chat</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ask questions about your documents</p>
      </div>

      {/* Document selector */}
      <div className="mb-4 flex items-center gap-2">
        {loadingDocs ? (
          <LoadingSpinner size="sm" />
        ) : (
          <select
            value={selectedDoc}
            onChange={e => setSelectedDoc(e.target.value)}
            className="input w-full max-w-md"
          >
            <option value="">— Select a document to chat with —</option>
            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>{doc.original_name}</option>
            ))}
          </select>
        )}
        {selectedDoc && messages.length > 0 && (
          <button
            onClick={handleClearChat}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-red-300 dark:hover:border-red-800 transition-colors"
            title="Clear chat history for this document"
          >
            <Trash2 size={14} />
            Clear
          </button>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 card overflow-y-auto p-4 space-y-4 min-h-0">
        {!selectedDoc ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <MessageSquare size={40} className="text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-slate-500 dark:text-slate-400">Select a document above to start chatting</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <Bot size={40} className="text-fenwick-400 mb-3" />
            <p className="font-medium text-slate-700 dark:text-slate-300">Ask anything about this document</p>
            <p className="text-sm text-slate-400 mt-1">Fenwick will answer based on the document content</p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-fenwick-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bot size={14} className="text-white" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-fenwick-600 text-white rounded-tr-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-sm'
              }`}>
                {msg.role === 'assistant' ? (
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User size={14} className="text-slate-600 dark:text-slate-300" />
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-fenwick-600 flex items-center justify-center flex-shrink-0">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="mt-3 flex gap-2">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={!selectedDoc || loading}
          placeholder={selectedDoc ? 'Ask a question... (Enter to send)' : 'Select a document first'}
          rows={1}
          className="input flex-1 resize-none"
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || !selectedDoc || loading}
          className="btn-primary px-4"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
