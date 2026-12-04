import { Moon, Sun } from 'lucide-react'
import { flushSync } from 'react-dom'
import type { ThemeMode } from '../../types'

interface ThemeToggleButtonProps {
  theme: ThemeMode
  ariaLabel: string
  onToggle: () => void
  className: string
}

export function ThemeToggleButton({ theme, ariaLabel, onToggle, className }: ThemeToggleButtonProps) {
  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const isSmallTouchscreen = window.matchMedia('(pointer: coarse)').matches
      && Math.min(window.screen.width, window.screen.height) < 768
    if (window.innerWidth < 768 || isSmallTouchscreen || !document.startViewTransition) {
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

    try {
      const transition = document.startViewTransition(() => flushSync(onToggle))
      void transition.ready.then(() => {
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
      }).catch((error: unknown) => {
        console.error('Không thể chạy hiệu ứng chuyển giao diện.', error)
      })
    } catch (error) {
      console.error('Không thể bắt đầu hiệu ứng chuyển giao diện; sẽ đổi theme ngay.', error)
      onToggle()
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={className}
    >
      {theme === 'light' ? <Moon size={16} /> : <Sun size={16} className="text-amber-400" />}
    </button>
  )
}
