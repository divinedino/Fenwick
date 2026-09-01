import { useEffect, useRef, useState } from 'react'
import { Send, MessageSquare, Cpu as Bot, User, Trash2, VolumeHigh as Volume2, VolumeX, BookOpen } from 'reicon-react'
import { listDocuments, sendChatMessage, getChatHistory, clearChatHistory } from '../utils/api'
import type { Document, ChatMessage } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import ReactMarkdown from 'react-markdown'
import { motion, AnimatePresence } from 'framer-motion'
import Modal from '../components/Modal'
import Select from '../components/Select'
import clsx from 'clsx'

export default function Chat() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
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

  const handleClearChat = () => {
    setShowClearConfirm(true)
  }

  const confirmClearChat = async () => {
    if (!selectedDoc || loading) return
    try {
      await clearChatHistory(selectedDoc)
      setMessages([])
    } catch (err) {
      alert('Failed to clear chat history. Please try again.')
    }
    setShowClearConfirm(false)
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-4rem)] w-full animate-fade-in pb-6">
      
      {/* Header & Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-5 pt-2 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Document Chat</h1>
          <p className="mt-1 text-sm text-foreground/60">Have a conversation with your study material</p>
        </div>
        
        <div className="flex items-center gap-3">
          {loadingDocs ? (
            <LoadingSpinner size="sm" />
          ) : (
            <Select
              value={selectedDoc}
              onChange={val => setSelectedDoc(val)}
              placeholder="Select a document..."
              icon={<BookOpen size={14} />}
              className="w-full sm:w-[260px]"
              options={documents.map(doc => ({
                value: doc.id,
                label: doc.original_name
              }))}
            />
          )}
          
          {selectedDoc && messages.length > 0 && (
            <button
              onClick={handleClearChat}
              className="p-2.5 rounded-lg border border-border/50 text-foreground/50 hover:text-danger hover:border-danger/30 hover:bg-danger/5 transition-colors"
              title="Clear chat history"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-2 sm:px-4 py-6 space-y-6">
        <AnimatePresence initial={false}>
          {!selectedDoc ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-20"
            >
              <div className="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center mb-5">
                <MessageSquare size={28} className="text-foreground/40" />
              </div>
              <p className="font-medium text-foreground">No document selected</p>
              <p className="text-sm text-foreground/50 mt-1 max-w-sm">
                Choose a document from the dropdown above to start a conversation with your material.
              </p>
            </motion.div>
          ) : messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-20"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                <Bot size={28} className="text-primary" />
              </div>
              <p className="font-medium text-foreground">Fenwick is ready</p>
              <p className="text-sm text-foreground/50 mt-1 max-w-sm">
                Ask specific questions, request definitions, or ask for a summary of the contents.
              </p>
            </motion.div>
          ) : (
            messages.map((msg, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={clsx('flex gap-4 max-w-[85%]', msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto')}
              >
                <div className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 shadow-sm',
                  msg.role === 'user' ? 'bg-primary text-white' : 'bg-foreground border border-border text-background'
                )}>
                  {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                </div>

                <div className={clsx(
                  'relative group rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed shadow-sm',
                  msg.role === 'user' 
                    ? 'bg-foreground text-background rounded-tr-sm' 
                    : 'bg-canvas border border-border/50 text-foreground rounded-tl-sm'
                )}>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => toggleSpeech(msg.content, i)}
                      className={clsx(
                        'absolute -right-10 top-2 p-2 rounded-full text-foreground/40 hover:text-primary hover:bg-primary/10 transition-colors duration-150',
                        speakingIndex === i ? 'text-primary bg-primary/10' : 'opacity-0 group-hover:opacity-100'
                      )}
                      title={speakingIndex === i ? 'Stop reading' : 'Read message out loud'}
                    >
                      {speakingIndex === i ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                  )}
                  {msg.role === 'assistant' ? (
                    <div className="prose prose-slate dark:prose-invert prose-p:leading-relaxed prose-pre:bg-background prose-pre:border prose-pre:border-border max-w-none text-foreground">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>

        {loading && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-4 max-w-[85%] mr-auto"
          >
            <div className="w-8 h-8 rounded-full bg-foreground border border-border text-background flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
              <Bot size={14} />
            </div>
            <div className="bg-canvas border border-border/50 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
              <div className="flex gap-1.5 items-center h-4">
                <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 mt-2">
        {/* Quick Action Pills */}
        {selectedDoc && !loading && messages.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4 justify-center">
            {[
              { text: 'Summarize', icon: '📝', prompt: 'Please summarize the key topics and main takeaways of this document.' },
              { text: 'Quiz me', icon: '❓', prompt: 'Ask me a question or quiz me on a key concept from this document to test my understanding.' },
              { text: 'Definitions', icon: '🔍', prompt: 'Extract and list the main vocabulary words, terms, and definitions from this document.' },
              { text: 'Study guide', icon: '🎓', prompt: 'Create a comprehensive study guide covering the main themes in this document.' }
            ].map((pill, idx) => (
              <button
                key={idx}
                onClick={() => sendMessageDirect(pill.prompt)}
                className="text-xs font-medium px-4 py-1.5 rounded-full bg-canvas hover:bg-foreground/5 text-foreground/70 hover:text-foreground border border-border/50 transition-all duration-200 active:scale-95 flex items-center gap-1.5 shadow-sm"
              >
                <span>{pill.icon}</span> {pill.text}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="relative group">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!selectedDoc || loading}
            placeholder={selectedDoc ? 'Ask a question about your document...' : 'Select a document to begin...'}
            rows={1}
            className="input w-full pl-5 pr-14 py-4 rounded-2xl bg-canvas border-border/50 shadow-sm focus:shadow-md transition-all resize-none overflow-hidden h-[54px]"
            style={{ minHeight: '54px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || !selectedDoc || loading}
            className={clsx(
              "absolute right-2 top-2 bottom-2 w-10 flex items-center justify-center rounded-xl transition-all duration-200",
              input.trim() && selectedDoc && !loading 
                ? "bg-primary text-white hover:opacity-90 shadow-sm scale-100" 
                : "bg-foreground/5 text-foreground/30 scale-95"
            )}
          >
            <Send size={15} className={input.trim() && selectedDoc && !loading ? "translate-x-[-1px] translate-y-[1px]" : ""} />
          </button>
        </div>
        <div className="text-center mt-3">
          <p className="text-[10px] text-foreground/40 font-medium">Fenwick can make mistakes. Consider verifying important information.</p>
        </div>
      </div>

      <Modal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear Chat History"
        description="Are you sure you want to clear all chat history for this document? This cannot be undone."
        confirmText="Clear History"
        isDanger={true}
        onConfirm={confirmClearChat}
      />
    </div>
  )
}
