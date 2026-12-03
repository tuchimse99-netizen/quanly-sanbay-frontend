import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import type { ThemeMode } from '../../types'

interface ThemeToggleButtonProps {
  theme: ThemeMode
  ariaLabel: string
  onToggle: () => void
  className: string
}

export function ThemeToggleButton({ theme, ariaLabel, onToggle, className }: ThemeToggleButtonProps) {
  const [isRippling, setIsRippling] = useState(false)
  const rippleTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current)
  }, [])

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current)
    setIsRippling(true)
    rippleTimer.current = window.setTimeout(() => setIsRippling(false), 550)

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onToggle()
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX || bounds.left + bounds.width / 2
    const y = event.clientY || bounds.top + bounds.height / 2
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const transition = document.startViewTransition(() => flushSync(onToggle))
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 400,
          easing: 'ease-out',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`theme-toggle-ripple relative isolate ${isRippling ? 'is-rippling' : ''} ${className}`}
    >
      <span className="relative z-10">
        {theme === 'light' ? <Moon size={16} /> : <Sun size={16} className="text-amber-400" />}
      </span>
    </button>
  )
}
