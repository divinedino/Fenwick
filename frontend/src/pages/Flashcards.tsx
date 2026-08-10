import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bot, Layers, ArrowLeft, ArrowRight, RotateCw, BookOpen } from 'lucide-react'
import { listDocuments, getFlashcards } from '../utils/api'
import type { Document, Flashcard } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { motion } from 'framer-motion'

export default function Flashcards() {
  const [searchParams] = useSearchParams()
  const urlDocId = searchParams.get('doc_id')

  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState(urlDocId || '')
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [loadingCards, setLoadingCards] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // Load documents
  useEffect(() => {
    const loadDocs = async () => {
      try {
        const docs = await listDocuments()
        setDocuments(docs.filter(d => d.status === 'ready'))
      } finally {
        setLoadingDocs(false)
      }
    }
    loadDocs()
  }, [])

  // Load flashcards when selected document changes
  useEffect(() => {
    if (!selectedDoc) {
      setFlashcards([])
      return
    }
    const loadCards = async () => {
      setLoadingCards(true)
      setCurrentIndex(0)
      setFlipped(false)
      try {
        const cards = await getFlashcards(selectedDoc)
        setFlashcards(cards)
      } catch (err) {
        alert('Failed to load flashcards. Please try again.')
      } finally {
        setLoadingCards(false)
      }
    }
    loadCards()
  }, [selectedDoc])

  const handleNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setFlipped(false)
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1)
      }, 150)
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setFlipped(false)
      setTimeout(() => {
        setCurrentIndex(prev => prev - 1)
      }, 150)
    }
  }

  const activeCard = flashcards[currentIndex]

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Flashcards</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Flip cards to practice concept recall from your materials
        </p>
      </div>

      {/* Select Document */}
      <div className="card p-4 flex items-center gap-3">
        <BookOpen size={16} className="text-slate-400" />
        <select
          value={selectedDoc}
          onChange={e => setSelectedDoc(e.target.value)}
          className="input flex-1 bg-transparent focus:ring-0"
          disabled={loadingDocs || loadingCards}
        >
          <option value="">— Select a document to study —</option>
          {documents.map(doc => (
            <option key={doc.id} value={doc.id}>
              {doc.original_name} ({doc.subject})
            </option>
          ))}
        </select>
      </div>

      {/* Active Area */}
      <div className="h-[360px] flex items-center justify-center">
        {loadingCards ? (
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner size="lg" label="Extracting terms & generating cards..." />
            <p className="text-xs text-slate-400 max-w-xs text-center">
              Generating flashcards can take 1-3 minutes depending on your computer's hardware (since it runs entirely offline).
            </p>
          </div>
        ) : !selectedDoc ? (
          <div className="text-center max-w-sm py-12">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800/40 flex items-center justify-center mx-auto mb-4">
              <Layers size={28} className="text-slate-400 dark:text-slate-500" />
            </div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">Choose a document</p>
            <p className="text-sm text-slate-400 mt-1">Select a document from the dropdown above to load your flashcards.</p>
          </div>
        ) : flashcards.length === 0 ? (
          <div className="text-center max-w-sm py-12">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/20 flex items-center justify-center mx-auto mb-4">
              <Bot size={28} className="text-amber-500" />
            </div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">No Flashcards Available</p>
            <p className="text-sm text-slate-400 mt-1">
              Could not extract flashcards from this document. Please try another file.
            </p>
          </div>
        ) : (
          <div className="w-full space-y-6">
            {/* 3D Flip Card Container */}
            <div 
              onClick={() => setFlipped(!flipped)}
              style={{ perspective: '1000px' }}
              className="w-full max-w-md h-64 cursor-pointer mx-auto relative select-none"
            >
              <div 
                style={{
                  transition: 'transform 0.6s',
                  transformStyle: 'preserve-3d',
                  transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                }}
                className="relative w-full h-full shadow-glow rounded-2xl"
              >
                {/* Front Side */}
                <div 
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0 card flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#111422] border border-slate-200/60 dark:border-slate-800/60 rounded-2xl"
                >
                  <span className="text-[10px] uppercase font-bold text-fenwick-500 tracking-wider mb-3">Concept / Question</span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
                    {activeCard.front}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-6 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-100 dark:border-slate-850">
                    <RotateCw size={12} className="animate-spin-slow text-fenwick-400" />
                    <span>Click to reveal definition</span>
                  </div>
                </div>

                {/* Back Side */}
                <div 
                  style={{ 
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)'
                  }}
                  className="absolute inset-0 card flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-fenwick-500/5 to-fenwick-600/10 dark:from-violet-950/20 dark:to-fenwick-950/20 border-2 border-fenwick-500/20 rounded-2xl"
                >
                  <span className="text-[10px] uppercase font-bold text-violet-500 dark:text-violet-400 tracking-wider mb-3">Definition / Answer</span>
                  <p className="text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed max-w-sm">
                    {activeCard.back}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-violet-400 mt-6 bg-violet-50/30 dark:bg-violet-950/30 px-3 py-1.5 rounded-full border border-violet-100/20">
                    <RotateCw size={12} className="text-violet-400" />
                    <span>Click to see concept</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Controller */}
            <div className="flex items-center justify-between max-w-md mx-auto px-4">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="btn-secondary p-3 rounded-full flex items-center justify-center disabled:opacity-40 disabled:hover:bg-transparent"
                title="Previous card"
              >
                <ArrowLeft size={18} />
              </button>

              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                {currentIndex + 1} of {flashcards.length}
              </span>

              <button
                onClick={handleNext}
                disabled={currentIndex === flashcards.length - 1}
                className="btn-secondary p-3 rounded-full flex items-center justify-center disabled:opacity-40 disabled:hover:bg-transparent"
                title="Next card"
              >
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
