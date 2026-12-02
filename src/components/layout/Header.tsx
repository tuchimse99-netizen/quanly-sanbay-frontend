import { Globe, Menu, Moon, Sun } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useLocation } from 'react-router-dom'
import { flushSync } from 'react-dom'
import { useAuth } from '../../auth/AuthProvider'

const titles: Record<string, { en: string; vi: string }> = {
  '/dashboard': { en: 'Overview', vi: 'Tổng quan' },
  '/flights': { en: 'Flights', vi: 'Chuyến bay' },
  '/aircraft': { en: 'Aircraft', vi: 'Máy bay' },
  '/airlines': { en: 'Airlines', vi: 'Hãng hàng không' },
  '/infrastructure': { en: 'Infrastructure & Gates', vi: 'Hạ tầng & Cổng' },
  '/tickets': { en: 'Tickets & Check-in', vi: 'Vé & Check-in' },
  '/passengers': { en: 'Passengers', vi: 'Hành khách' },
  '/analytics': { en: 'Analytics', vi: 'Thống kê' },
  '/staff': { en: 'Employee Accounts', vi: 'Quản lý tài khoản của nhân viên' },
  '/messages': { en: 'Announcements & Dispatch', vi: 'Thông báo & Điều phối' },
  '/settings': { en: 'Settings', vi: 'Cài đặt' },
}

export function Header() {
  const { theme, toggleTheme, language, toggleLanguage, mobileMenuOpen, setMobileMenuOpen } = useAppStore()
  const { user } = useAuth()
  const location = useLocation()
  const userName = user?.full_name || user?.username || ''

  const currentTitle = titles[location.pathname]?.[language] ?? (language === 'vi' ? 'Quản trị' : 'Admin')

  // 🚀 HIỆU ỨNG LAN TỎA SÁNG/TỐI (TỐI ƯU 60 FPS)
  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Kiểm tra hỗ trợ trình duyệt
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toggleTheme()
      return
    }

    const x = event.clientX
    const y = event.clientY
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )

    // Ép React cập nhật DOM đồng bộ trong callback
    const transition = document.startViewTransition(() => {
      flushSync(() => {
        toggleTheme()
      })
    })

    // Cho màn hình MỚI mở rộng hình tròn đè lên màn hình CŨ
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
        }
      )
    })
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e5e0dc] bg-gradient-to-r from-[#fffdfa]/95 via-white/95 to-[#f8f3ee]/95 px-4 shadow-[0_8px_24px_-22px_rgba(35,28,25,0.5)] backdrop-blur-xl md:px-6 dark:border-white/[0.08] dark:from-[#0d1120]/95 dark:via-[#101421]/95 dark:to-[#171722]/95 dark:shadow-black/20">
      <div className="flex items-center gap-6">
        <button 
          type="button"
          onClick={() => setMobileMenuOpen(true)} 
          aria-label={language === 'vi' ? 'Mở menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-[#f3e9e1] hover:text-[#a95034] md:hidden dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-[#e79070]"
        >
          <Menu size={20} />
        </button>

        <h1 className="hidden shrink-0 text-base font-bold tracking-tight text-slate-900 md:block dark:text-[#f5efe5]">
          {currentTitle}
        </h1>

      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleLanguage}
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e8dfd6] bg-white/65 px-3 text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-[#d8754e]/40 hover:bg-[#fffaf6] dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-200 dark:hover:border-[#d8754e]/40 dark:hover:bg-white/[0.08]"
        >
          <Globe size={14} className="text-[#b95838] dark:text-[#e79070]" />
          <span>{language === 'en' ? 'EN' : 'VI'}</span>
        </button>

        <button
          onClick={handleToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e8dfd6] bg-white/65 text-slate-600 shadow-sm transition-all hover:border-[#c9a66b]/50 hover:bg-[#fffaf1] dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:border-[#c9a66b]/40 dark:hover:bg-white/[0.08]"
          title="Chuyển chế độ Sáng / Tối"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} className="text-amber-400" />}
        </button>

        <div className="ml-2 flex items-center gap-3 border-l border-[#e5e0dc] pl-3.5 dark:border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#bd5b3b] via-[#d8754e] to-[#c9a66b] text-sm font-bold text-white shadow-sm ring-2 ring-[#d8754e]/20">
            {userName.charAt(0) || '?'}
          </div>
          <div className="hidden lg:block leading-tight">
            <p className="text-xs font-bold text-slate-900 dark:text-white">{userName}</p>
            <p className="text-[11px] font-semibold text-[#a75a3d] dark:text-[#d49a7d]">{user?.role}</p>
          </div>
        </div>
      </div>
    </header>
  )
}