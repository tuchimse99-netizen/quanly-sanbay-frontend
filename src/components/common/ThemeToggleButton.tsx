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
    document.documentElement.classList.remove('theme-toggle-transition-fallback')
    document.documentElement.style.removeProperty('--theme-toggle-x')
    document.documentElement.style.removeProperty('--theme-toggle-y')
  }, [])

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (rippleTimer.current !== null) window.clearTimeout(rippleTimer.current)
    const root = document.documentElement
    root.classList.remove('theme-toggle-transition-fallback')
    root.style.removeProperty('--theme-toggle-x')
    root.style.removeProperty('--theme-toggle-y')
    setIsRippling(true)
    rippleTimer.current = window.setTimeout(() => {
      setIsRippling(false)
      root.classList.remove('theme-toggle-transition-fallback')
      root.style.removeProperty('--theme-toggle-x')
      root.style.removeProperty('--theme-toggle-y')
    }, 550)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onToggle()
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    const x = bounds.left + bounds.width / 2
    const y = bounds.top + bounds.height / 2
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const startFallbackAnimation = () => {
      root.style.setProperty('--theme-toggle-x', `${x}px`)
      root.style.setProperty('--theme-toggle-y', `${y}px`)
      void root.offsetWidth
      root.classList.add('theme-toggle-transition-fallback')
    }

    if (!document.startViewTransition) {
      onToggle()
      startFallbackAnimation()
      return
    }

    try {
      const transition = document.startViewTransition(() => flushSync(onToggle))
      void transition.ready.then(() => {
        root.animate(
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
      }).catch(startFallbackAnimation)
    } catch {
      onToggle()
      startFallbackAnimation()
    }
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
