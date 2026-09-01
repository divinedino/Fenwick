import clsx from 'clsx'

interface Props {
  status: 'processing' | 'ready' | 'error' | string
}

export default function StatusBadge({ status }: Props) {
  return (
    <span className={clsx('badge', {
      'badge-green': status === 'ready',
      'badge-yellow': status === 'processing',
      'badge-red': status === 'error',
      'badge-gray': !['ready','processing','error'].includes(status)
    })}>
      {status === 'processing' && (
        <span className="mr-1 inline-block w-1.5 h-1.5 rounded-full bg-accent/10 animate-pulse" />
      )}
      {status}
    </span>
  )
}
