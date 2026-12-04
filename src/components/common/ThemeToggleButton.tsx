import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import type { ThemeMode } from '../../types'

interface ThemeToggleButtonProps {
  theme: ThemeMode
  ariaLabel: string
  onToggle: () => void
  className: string
}

export function ThemeToggleButton({ theme, ariaLabel, onToggle, className }: ThemeToggleButtonProps) {
  const [ripple, setRipple] = useState<{ id: number; x: number; y: number; theme: ThemeMode } | null>(null)
  const rippleTimer = useRef<number | null>(null)
  const rippleId = useRef(0)

  useEffect(() => () => {
    if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current)
  }, [])

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current)
    const bounds = event.currentTarget.getBoundingClientRect()
    setRipple({
      id: ++rippleId.current,
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
      theme: theme === 'light' ? 'dark' : 'light',
    })
    rippleTimer.current = window.setTimeout(() => setRipple(null), 450)
    onToggle()
  }

  return (
    <>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={className}
      >
        {theme === 'light' ? <Moon size={16} /> : <Sun size={16} className="text-amber-400" />}
      </button>
      {ripple && createPortal(
        <div
          key={ripple.id}
          aria-hidden="true"
          className="theme-toggle-overlay"
          style={{
            '--theme-toggle-x': `${ripple.x}px`,
            '--theme-toggle-y': `${ripple.y}px`,
            backgroundColor: ripple.theme === 'dark' ? '#11131d' : '#faf8f5',
          } as CSSProperties}
        />,
        document.body,
      )}
    </>
  )
}
