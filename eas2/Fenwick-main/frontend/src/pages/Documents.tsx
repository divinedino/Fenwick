import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Trash2, Refresh as RefreshCw, FileText, Folder, FolderOpen, Layers, ChevronDown, ChevronRight, Tag } from 'reicon-react'
import { listDocuments, uploadDocument, deleteDocument, getDocument, updateDocumentSubject } from '../utils/api'
import type { Document } from '../types'
import StatusBadge from '../components/StatusBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatFileSize, formatDate, getFileTypeIcon } from '../utils/helpers'
import clsx from 'clsx'
import Modal from '../components/Modal'

export default function Documents() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [subject, setSubject] = useState('General')
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
  const [docToDelete, setDocToDelete] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [docToEditSubject, setDocToEditSubject] = useState<{id: string, subject: string} | null>(null)
  const [newSubjectValue, setNewSubjectValue] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const load = async () => {
    try {
      const docs = await listDocuments()
      setDocuments(docs)
    } finally {
      setLoading(false)
    }
  }

  // Poll documents that are still processing
  useEffect(() => {
    load()
    pollingRef.current = setInterval(async () => {
      const docs = await listDocuments()
      setDocuments(docs)
    }, 4000)
    return () => { if (pollingRef.current) clearInterval(pollingRef.current) }
  }, [])

  const handleFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    setUploading(true)
    for (const file of fileArray) {
      try {
        await uploadDocument(file, subject)
      } catch (err: any) {
        alert(err.response?.data?.detail || `Failed to upload ${file.name}`)
      }
    }
    await load()
    setUploading(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files)
  }

  const handleDelete = (id: string) => {
    setDocToDelete(id)
  }

  const confirmDelete = async () => {
    if (!docToDelete) return
    setIsDeleting(true)
    try {
      await deleteDocument(docToDelete)
      setDocuments(prev => prev.filter(d => d.id !== docToDelete))
      setDocToDelete(null)
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to delete document. It may be locked by another process.")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEditSubject = (docId: string, currentSubject: string) => {
    setDocToEditSubject({ id: docId, subject: currentSubject })
    setNewSubjectValue(currentSubject || 'General')
  }

  const confirmEditSubject = async () => {
    if (!docToEditSubject) return
    try {
      await updateDocumentSubject(docToEditSubject.id, newSubjectValue.trim())
      await load()
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update subject tag.")
    }
    setDocToEditSubject(null)
  }

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-4rem)] flex flex-col pb-6 animate-fade-in">
      
      {/* Header & Tag Configuration */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Documents</h1>
          <p className="mt-1 text-sm text-foreground/60">
            Upload study materials to build your knowledge base
          </p>
        </div>
        
        <div className="flex items-center gap-2.5 bg-canvas border border-border/50 rounded-xl px-4 py-2 shadow-sm">
          <Tag size={14} className="text-foreground/40" />
          <label className="text-xs font-semibold text-foreground/70 whitespace-nowrap">Subject Tag:</label>
          <input
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="e.g. Biology"
            className="bg-transparent border-0 text-sm font-semibold focus:ring-0 w-28 px-1 text-foreground placeholder:font-normal placeholder:text-foreground/30"
          />
        </div>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={clsx(
          "shrink-0 p-8 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-all duration-200 mb-8",
          dragOver 
            ? "border-primary bg-primary/5" 
            : "border-border/60 bg-foreground/5 hover:border-primary/40 hover:bg-foreground/[0.07]"
        )}
      >
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.docx,.doc,.txt,.md,.png,.jpg,.jpeg,.webp,.epub,.bmp,.tiff"
          onChange={e => e.target.files && handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="flex flex-col items-center justify-center py-2">
            <LoadingSpinner size="md" />
            <p className="text-sm font-medium text-foreground/80 mt-4">Processing document...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-background flex items-center justify-center mb-3 shadow-sm border border-border/40">
              <Upload size={20} className="text-primary" />
            </div>
            <p className="font-semibold text-foreground/90">
              Drop files here or click to browse
            </p>
            <p className="text-xs text-foreground/50 mt-1.5 font-medium">
              Supports PDF, DOCX, TXT, EPUB, PNG, JPG, WebP and more
            </p>
          </div>
        )}
      </div>

      {/* Document List Header */}
      <div className="flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between mb-4 shrink-0 px-1">
          <h2 className="text-sm font-semibold text-foreground">
            {documents.length} Document{documents.length !== 1 ? 's' : ''}
          </h2>
          <button 
            onClick={load} 
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <RefreshCw size={14} /> 
            <span>Refresh</span>
          </button>
        </div>

        {/* Document List Scrollable Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
          {loading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner size="md" />
            </div>
          ) : documents.length === 0 ? (
            <div className="w-full h-full min-h-[200px] flex flex-col items-center justify-center text-center bg-canvas rounded-2xl border border-border/50 border-dashed">
              <div className="w-14 h-14 rounded-2xl bg-foreground/5 flex items-center justify-center mb-4">
                <FileText size={24} className="text-foreground/40" />
              </div>
              <p className="font-medium text-foreground/80">No documents yet</p>
              <p className="text-sm text-foreground/50 mt-1">Upload a file above to start building your library.</p>
            </div>
          ) : (() => {
            // Group documents by subject
            const grouped = documents.reduce<Record<string, Document[]>>((acc, doc) => {
              const subj = doc.subject || 'General'
              if (!acc[subj]) acc[subj] = []
              acc[subj].push(doc)
              return acc
            }, {})

            const toggleFolder = (subj: string) => {
              setExpandedFolders(prev => ({
                ...prev,
                [subj]: prev[subj] === false ? true : false // default is true (expanded)
              }))
            }

            return Object.entries(grouped).map(([subj, docs]) => {
              const isExpanded = expandedFolders[subj] !== false
              return (
                <div key={subj} className="space-y-2 border border-border/50 rounded-2xl p-2 bg-canvas">
                  {/* Folder Header Row */}
                  <div 
                    onClick={() => toggleFolder(subj)}
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-foreground/5 rounded-xl transition-colors duration-150 select-none group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        {isExpanded ? (
                          <FolderOpen className="text-primary" size={16} />
                        ) : (
                          <Folder className="text-primary/70" size={16} />
                        )}
                      </div>
                      <span className="font-semibold text-[15px] text-foreground group-hover:text-primary transition-colors">
                        {subj}
                      </span>
                      <span className="text-[11px] font-bold bg-foreground/10 text-foreground/70 px-2 py-0.5 rounded-full ml-1">
                        {docs.length} file{docs.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="w-8 h-8 flex items-center justify-center">
                      {isExpanded ? (
                        <ChevronDown className="text-foreground/40" size={18} />
                      ) : (
                        <ChevronRight className="text-foreground/40" size={18} />
                      )}
                    </div>
                  </div>

                  {/* Folder Contents */}
                  {isExpanded && (
                    <div className="space-y-2 pl-2 pr-2 pb-2">
                      {docs.map(doc => (
                        <div key={doc.id} className="card p-3.5 flex items-center gap-4 hover:shadow-md transition-all duration-200 bg-background border border-border/40 group">
                          <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center shrink-0">
                            <span className="text-xl">{getFileTypeIcon(doc.file_type)}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-foreground truncate">{doc.original_name}</p>
                            <div className="flex items-center gap-2.5 mt-1 font-medium flex-wrap">
                              <span className="text-[11px] text-foreground/50">{formatFileSize(doc.file_size)}</span>
                              {doc.page_count > 0 && (
                                <>
                                  <span className="text-[10px] text-border/60">•</span>
                                  <span className="text-[11px] text-foreground/50">{doc.page_count} pages</span>
                                </>
                              )}
                              <span className="text-[10px] text-border/60">•</span>
                              <span className="text-[11px] text-foreground/50">{formatDate(doc.created_at)}</span>
                            </div>
                            {doc.error_message && (
                              <p className="text-[11px] font-medium text-danger mt-1.5">{doc.error_message}</p>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-3 shrink-0 pl-2">
                            <div className="hidden sm:block">
                              <StatusBadge status={doc.status} />
                            </div>

                            <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 gap-1.5">
                              {/* Study Flashcards Link */}
                              {doc.status === 'ready' && (
                                <Link
                                  to={`/flashcards?doc_id=${doc.id}`}
                                  className="w-8 h-8 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-colors"
                                  title="Study Flashcards"
                                >
                                  <Layers size={14} />
                                </Link>
                              )}

                              {/* Edit Subject Tag */}
                              <button
                                onClick={() => handleEditSubject(doc.id, doc.subject)}
                                className="w-8 h-8 rounded-lg text-foreground/50 hover:bg-foreground/5 hover:text-foreground flex items-center justify-center transition-colors"
                                title="Edit Subject Tag"
                              >
                                <Tag size={14} />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => handleDelete(doc.id)}
                                className="w-8 h-8 rounded-lg text-foreground/50 hover:bg-danger/10 hover:text-danger flex items-center justify-center transition-colors"
                                title="Delete document"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          })()}
        </div>
      </div>

      <Modal
        isOpen={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        title="Delete Document"
        description="Are you sure you want to delete this document and all its generated assessments? This action cannot be undone."
        confirmText="Delete"
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
      />

      <Modal
        isOpen={!!docToEditSubject}
        onClose={() => setDocToEditSubject(null)}
        title="Edit Subject Tag"
        description="Enter a new subject tag for this document:"
        confirmText="Save"
        onConfirm={confirmEditSubject}
      >
        <input
          autoFocus
          value={newSubjectValue}
          onChange={e => setNewSubjectValue(e.target.value)}
          className="input w-full bg-background mt-2"
          onKeyDown={e => {
            if (e.key === 'Enter') {
              confirmEditSubject()
            }
          }}
        />
      </Modal>
    </div>
  )
}
