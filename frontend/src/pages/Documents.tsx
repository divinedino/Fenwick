import { useEffect, useRef, useState } from 'react'
import { Upload, Trash2, RefreshCw, FileText } from 'lucide-react'
import { listDocuments, uploadDocument, deleteDocument, getDocument } from '../utils/api'
import type { Document } from '../types'
import StatusBadge from '../components/StatusBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatFileSize, formatDate, getFileTypeIcon } from '../utils/helpers'

export default function Documents() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [subject, setSubject] = useState('General')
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

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this document and all its assessments?')) return
    await deleteDocument(id)
    setDocuments(prev => prev.filter(d => d.id !== id))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Documents</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Upload study materials to build your knowledge base
        </p>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`card p-8 border-2 border-dashed cursor-pointer text-center transition-all duration-200
          ${dragOver
            ? 'border-fenwick-500 bg-fenwick-50 dark:bg-fenwick-950/30'
            : 'border-slate-200 dark:border-slate-700 hover:border-fenwick-400 dark:hover:border-fenwick-600'
          }`}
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
          <LoadingSpinner size="lg" label="Uploading and processing..." />
        ) : (
          <>
            <Upload size={32} className="mx-auto text-fenwick-400 mb-3" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Drop files here or click to browse
            </p>
            <p className="text-sm text-slate-400 mt-1">
              PDF, DOCX, TXT, EPUB, PNG, JPG, WebP and more
            </p>
          </>
        )}
      </div>

      {/* Subject tag */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Subject tag:</label>
        <input
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="e.g. Biology, History, Math..."
          className="input w-48"
        />
      </div>

      {/* Document List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {documents.length} document{documents.length !== 1 ? 's' : ''}
          </h2>
          <button onClick={load} className="btn-secondary text-xs py-1.5">
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {loading ? (
          <LoadingSpinner className="py-8" />
        ) : documents.length === 0 ? (
          <div className="card p-12 text-center">
            <FileText size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-slate-500 dark:text-slate-400">No documents yet. Upload one above to get started.</p>
          </div>
        ) : (
          documents.map(doc => (
            <div key={doc.id} className="card p-4 flex items-center gap-4 hover:shadow-md transition-shadow">
              <span className="text-2xl">{getFileTypeIcon(doc.file_type)}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 dark:text-white truncate">{doc.original_name}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="badge-gray badge text-xs">{doc.subject}</span>
                  <span className="text-xs text-slate-400">{formatFileSize(doc.file_size)}</span>
                  {doc.page_count > 0 && (
                    <span className="text-xs text-slate-400">{doc.page_count} pages</span>
                  )}
                  {doc.chunk_count > 0 && (
                    <span className="text-xs text-slate-400">{doc.chunk_count} chunks</span>
                  )}
                  <span className="text-xs text-slate-400">{formatDate(doc.created_at)}</span>
                </div>
                {doc.error_message && (
                  <p className="text-xs text-red-500 mt-1">{doc.error_message}</p>
                )}
              </div>
              <StatusBadge status={doc.status} />
              <button
                onClick={() => handleDelete(doc.id)}
                className="btn-danger p-2 rounded-lg"
                title="Delete document"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
