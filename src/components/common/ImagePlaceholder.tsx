import { Image } from 'lucide-react'
import { useEffect, useState } from 'react'

type ImagePlaceholderProps = {
  src?: string | null
  label: string
  className?: string
}

export function ImagePlaceholder({ src, label, className = '' }: ImagePlaceholderProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-600 dark:bg-slate-800/60 ${className}`}>
      {src && !failed ? (
        <img src={src} alt={label} onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <span className="flex flex-col items-center gap-1 px-2 text-center">
          <Image size={18} aria-hidden="true" />
          <span className="text-[10px] leading-tight">{label}</span>
        </span>
      )}
    </div>
  )
}
