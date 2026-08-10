import { useEffect, useRef, useState } from 'react'
import { Send, MessageSquare, Bot, User, Trash2, Volume2, VolumeX } from 'lucide-react'
import { listDocuments, sendChatMessage, getChatHistory, clearChatHistory } from '../utils/api'
import type { Document, ChatMessage } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import ReactMarkdown from 'react-markdown'
import { motion, AnimatePresence } from 'framer-motion'

export default function Chat() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null)

  const toggleSpeech = (text: string, index: number) => {
    if (speakingIndex === index) {
      window.speechSynthesis.cancel()
      setSpeakingIndex(null)
    } else {
      window.speechSynthesis.cancel()
      const cleanText = text.replace(/[*#`_\-\[\]]/g, '').trim()
      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.onend = () => setSpeakingIndex(null)
      utterance.onerror = () => setSpeakingIndex(null)
      window.speechSynthesis.speak(utterance)
      setSpeakingIndex(index)
    }
  }

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel()
    }
  }, [])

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
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }, [messages, loading])

  const sendMessageDirect = async (text: string) => {
    if (!text.trim() || !selectedDoc || loading) return
    const userMsg: ChatMessage = { role: 'user', content: text.trim() }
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

  const handleSend = () => {
    sendMessageDirect(input)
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
    <div className="flex flex-col h-full animate-fade-in" style={{ height: 'calc(100vh - 5rem)' }}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Document Chat</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ask questions and study with your uploaded documents</p>
        </div>
      </div>

      {/* Selector Area */}
      <div className="mb-4 flex items-center gap-3 p-4 card">
        <div className="flex-1">
          {loadingDocs ? (
            <LoadingSpinner size="sm" />
          ) : (
            <select
              value={selectedDoc}
              onChange={e => setSelectedDoc(e.target.value)}
              className="input w-full max-w-md bg-transparent focus:ring-0"
            >
              <option value="">— Select a document to study —</option>
              {documents.map(doc => (
                <option key={doc.id} value={doc.id}>{doc.original_name}</option>
              ))}
            </select>
          )}
        </div>
        {selectedDoc && messages.length > 0 && (
          <button
            onClick={handleClearChat}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 px-3 py-2 rounded-xl border border-slate-200/60 dark:border-slate-800/60 hover:border-red-300 dark:hover:border-red-900 transition-colors"
            title="Clear chat history"
          >
            <Trash2 size={13} />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 card overflow-y-auto p-6 space-y-4 min-h-0 bg-[#f8fafc]/50 dark:bg-[#0c0e15]/40">
        <AnimatePresence initial={false}>
          {!selectedDoc ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-12"
            >
              <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800/40 flex items-center justify-center mb-4">
                <MessageSquare size={28} className="text-slate-400 dark:text-slate-500" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-350">Select a document</p>
              <p className="text-sm text-slate-400 mt-1">Choose a document from the dropdown above to start chatting.</p>
            </motion.div>
          ) : messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-12"
            >
              <div className="w-16 h-16 rounded-2xl bg-fenwick-50 dark:bg-fenwick-950/20 flex items-center justify-center mb-4 shadow-glow">
                <Bot size={28} className="text-fenwick-500" />
              </div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">Chat with your Document</p>
              <p className="text-sm text-slate-400 mt-1 max-w-sm">
                Ask any specific questions, request definitions, or ask for a summary of the contents.
              </p>
            </motion.div>
          ) : (
            messages.map((msg, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fenwick-500 to-fenwick-600 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                    <Bot size={16} className="text-white" />
                  </div>
                )}
                <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed relative group ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-fenwick-600 to-fenwick-500 text-white rounded-tr-sm shadow-sm'
                    : 'bg-white dark:bg-[#151926] text-slate-850 dark:text-slate-205 border border-slate-100/80 dark:border-slate-800/80 rounded-tl-sm shadow-sm'
                }`}>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => toggleSpeech(msg.content, i)}
                      className={`absolute top-2 right-2 p-1.5 rounded-lg text-slate-400 hover:text-fenwick-500 dark:hover:text-fenwick-400 hover:bg-slate-50 dark:hover:bg-slate-850 transition-opacity duration-150 ${
                        speakingIndex === i ? 'opacity-100 text-red-500' : 'opacity-50 hover:opacity-100'
                      }`}
                      title={speakingIndex === i ? 'Stop reading' : 'Read message out loud'}
                    >
                      {speakingIndex === i ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>
                  )}
                  {msg.role === 'assistant' ? (
                    <div className="prose prose-slate dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 pr-6">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5 border border-slate-300/20 dark:border-slate-700/20">
                    <User size={15} className="text-slate-600 dark:text-slate-305" />
                  </div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>

        {loading && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3 justify-start"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fenwick-500 to-fenwick-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Bot size={16} className="text-white" />
            </div>
            <div className="bg-white dark:bg-[#151926] border border-slate-100/80 dark:border-slate-800/80 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
              <div className="flex gap-1.5 items-center">
                <span className="w-2 h-2 rounded-full bg-fenwick-500 dark:bg-fenwick-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-fenwick-500 dark:bg-fenwick-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-fenwick-500 dark:bg-fenwick-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Action Pills */}
      {selectedDoc && !loading && messages.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3 mt-1 justify-start">
          {[
            { text: '📝 Summarize key topics', prompt: 'Please summarize the key topics and main takeaways of this document.' },
            { text: '❓ Quiz me on a concept', prompt: 'Ask me a question or quiz me on a key concept from this document to test my understanding.' },
            { text: '🔍 List definitions', prompt: 'Extract and list the main vocabulary words, terms, and definitions from this document.' },
            { text: '🎓 Create a study guide', prompt: 'Create a comprehensive study guide covering the main themes in this document.' }
          ].map((pill, idx) => (
            <button
              key={idx}
              onClick={() => sendMessageDirect(pill.prompt)}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white/60 hover:bg-white dark:bg-[#151926]/60 dark:hover:bg-[#151926] text-slate-600 hover:text-fenwick-600 dark:text-slate-400 dark:hover:text-fenwick-400 border border-slate-200/50 dark:border-slate-800/50 transition-all duration-150 active:scale-95 shadow-sm"
            >
              {pill.text}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <div className="mt-3 flex gap-2 p-1.5 card items-center">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={!selectedDoc || loading}
          placeholder={selectedDoc ? 'Ask a question about the document... (Enter to send)' : 'Select a document to begin'}
          rows={1}
          className="input flex-1 resize-none bg-transparent border-0 focus:ring-0 focus:outline-none py-2 text-sm"
        />
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSend}
          disabled={!input.trim() || !selectedDoc || loading}
          className="btn-primary px-5 py-2.5 rounded-xl flex items-center justify-center"
        >
          <Send size={15} />
        </motion.button>
      </div>
    </div>
  )
}
