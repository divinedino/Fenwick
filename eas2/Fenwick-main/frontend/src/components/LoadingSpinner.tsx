import clsx from 'clsx'

interface Props {
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
}

const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' }

export default function LoadingSpinner({ size = 'md', label, className }: Props) {
  return (
    <div className={clsx('flex flex-col items-center gap-3', className)}>
      <div className={clsx(
        sizes[size],
        'rounded-full border-2 border-primary/20 border-t-primary animate-spin'
      )} />
      {label && <p className="text-sm text-foreground/60">{label}</p>}
    </div>
  )
}
