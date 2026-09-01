import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Cpu as Bot, Layers, ArrowLeft, ArrowRight, Redo as RotateCw, BookOpen } from 'reicon-react'
import { listDocuments, getFlashcards } from '../utils/api'
import type { Document, Flashcard } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import { motion } from 'framer-motion'
import Select from '../components/Select'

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
    <div className="max-w-5xl mx-auto h-[calc(100vh-4rem)] flex flex-col pb-6 animate-fade-in">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Study Flashcards</h1>
          <p className="mt-1 text-sm text-foreground/60">
            Flip cards to practice concept recall from your materials
          </p>
        </div>

        {/* Select Document */}
        <Select
          value={selectedDoc}
          onChange={val => setSelectedDoc(val)}
          placeholder="Select a document to study"
          icon={<BookOpen size={16} />}
          disabled={loadingDocs || loadingCards}
          className="w-full sm:w-[360px]"
          options={documents.map(doc => ({
            value: doc.id,
            label: `${doc.original_name} (${doc.subject})`
          }))}
        />
      </div>

      {/* Active Area */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-0">
        {loadingCards ? (
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner size="lg" label="Extracting terms & generating cards..." />
            <p className="text-xs text-foreground/60 max-w-xs text-center">
              Generating flashcards can take 1-3 minutes depending on your computer's hardware (since it runs entirely offline).
            </p>
          </div>
        ) : !selectedDoc ? (
          <div className="text-center max-w-sm py-12">
            <div className="w-16 h-16 rounded-2xl bg-background/40 flex items-center justify-center mx-auto mb-4">
              <Layers size={28} className="text-foreground/60" />
            </div>
            <p className="font-semibold text-foreground/90">Choose a document</p>
            <p className="text-sm text-foreground/60 mt-1">Select a document from the dropdown above to load your flashcards.</p>
          </div>
        ) : flashcards.length === 0 ? (
          <div className="text-center max-w-sm py-12">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-accent/10/20 flex items-center justify-center mx-auto mb-4">
              <Bot size={28} className="text-accent" />
            </div>
            <p className="font-semibold text-foreground/90">No Flashcards Available</p>
            <p className="text-sm text-foreground/60 mt-1">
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
                  className="absolute inset-0 card flex flex-col items-center justify-center p-8 text-center bg-canvas dark:bg-[#111422] border border-border/60 /60 rounded-2xl"
                >
                  <span className="text-[10px] uppercase font-bold text-primary tracking-wider mb-3">Concept / Question</span>
                  <h3 className="text-xl font-bold text-foreground leading-snug">
                    {activeCard.front}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-foreground/60 mt-6 bg-canvas px-3 py-1.5 rounded-full border border-slate-100">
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
                  className="absolute inset-0 card flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-fenwick-500/5 to-fenwick-600/10 dark:from-violet-950/20 dark:to-fenwick-950/20 border-2 border-primary/20 rounded-2xl"
                >
                  <span className="text-[10px] uppercase font-bold text-secondary dark:text-secondary tracking-wider mb-3">Definition / Answer</span>
                  <p className="text-base font-medium text-foreground leading-relaxed max-w-sm">
                    {activeCard.back}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-secondary mt-6 bg-violet-50/30 dark:bg-secondary/10/30 px-3 py-1.5 rounded-full border border-secondary/30/20">
                    <RotateCw size={12} className="text-secondary" />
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

              <span className="text-sm font-semibold text-foreground/60 tracking-wide">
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
