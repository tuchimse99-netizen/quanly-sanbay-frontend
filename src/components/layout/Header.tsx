import { Globe, Menu } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthProvider'
import { ThemeToggleButton } from '../common/ThemeToggleButton'

const titles: Record<string, { en: string; vi: string }> = {
  '/dashboard': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/flights': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/aircraft': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/airlines': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/infrastructure': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/tickets': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/passengers': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/analytics': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/statistics': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/staff': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/messages': { en: 'Airport Management', vi: 'Quản lý sân bay' },
  '/settings': { en: 'Airport Management', vi: 'Quản lý sân bay' },
}

export function Header() {
  const { theme, toggleTheme, language, toggleLanguage, mobileMenuOpen, setMobileMenuOpen } = useAppStore()
  const { user } = useAuth()
  const location = useLocation()
  const userName = user?.full_name || user?.username || ''

  const currentTitle = titles[location.pathname]?.[language] ?? (language === 'vi' ? 'Quản lý sân bay' : 'Airport Management')

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sky-200 bg-white px-4 shadow-sm md:px-6 dark:border-white/[0.08] dark:bg-gradient-to-r dark:from-[#0d1120]/95 dark:via-[#101421]/95 dark:to-[#171722]/95 dark:shadow-black/20">
      <div className="flex items-center gap-6">
        <button 
          type="button"
          onClick={() => setMobileMenuOpen(true)} 
          aria-label={language === 'vi' ? 'Mở menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-sky-50 hover:text-sky-700 md:hidden dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-[#e79070]"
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
          className="flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-200 dark:hover:border-[#d8754e]/40 dark:hover:bg-white/[0.08]"
        >
          <Globe size={14} className="text-sky-700 dark:text-[#e79070]" />
          <span>{language === 'en' ? 'EN' : 'VI'}</span>
        </button>

        <ThemeToggleButton
          theme={theme}
          onToggle={toggleTheme}
          ariaLabel="Chuyển chế độ Sáng / Tối"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-white text-slate-600 shadow-sm transition-all hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:border-[#c9a66b]/40 dark:hover:bg-white/[0.08]"
        />

        <div className="ml-2 flex items-center gap-3 border-l border-sky-200 pl-3.5 dark:border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-600 via-sky-500 to-cyan-500 text-sm font-bold text-white shadow-sm ring-2 ring-sky-600/20 dark:from-[#bd5b3b] dark:via-[#d8754e] dark:to-[#c9a66b] dark:ring-[#d8754e]/20">
            {userName.charAt(0) || '?'}
          </div>
          <div className="hidden lg:block leading-tight">
            <p className="text-xs font-bold text-slate-900 dark:text-white">{userName}</p>
            <p className="text-[11px] font-semibold text-sky-700 dark:text-[#d49a7d]">{user?.role}</p>
          </div>
        </div>
      </div>
    </header>
  )
}