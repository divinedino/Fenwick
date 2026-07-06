export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

export function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400'
  if (score >= 60) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}

export function getScoreBadge(score: number): string {
  if (score >= 80) return 'badge-green'
  if (score >= 60) return 'badge-yellow'
  return 'badge-red'
}

export function getScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent'
  if (score >= 80) return 'Great'
  if (score >= 70) return 'Good'
  if (score >= 60) return 'Fair'
  return 'Needs Work'
}

export function getFileTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    pdf: '📄', docx: '📝', doc: '📝',
    txt: '📃', md: '📃',
    png: '🖼️', jpg: '🖼️', jpeg: '🖼️',
    webp: '🖼️', bmp: '🖼️', tiff: '🖼️',
    epub: '📚'
  }
  return icons[type.toLowerCase()] || '📁'
}

export function getDifficultyColor(difficulty: string): string {
  const map: Record<string, string> = {
    easy: 'badge-green',
    medium: 'badge-yellow',
    hard: 'badge-red'
  }
  return map[difficulty] || 'badge-gray'
}

export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '…' : str
}
