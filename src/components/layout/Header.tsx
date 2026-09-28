import { Bell, Globe, Menu, Moon, Search, Sun, Command } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { flushSync } from 'react-dom'

const titles: Record<string, { en: string; vi: string }> = {
  '/dashboard': { en: 'Overview', vi: 'Tổng quan' },
  '/products': { en: 'Products', vi: 'Sản phẩm' },
  '/categories': { en: 'Categories', vi: 'Danh mục' },
  '/orders': { en: 'Orders', vi: 'Đơn hàng' },
  '/customers': { en: 'Customers', vi: 'Khách hàng' },
  '/analytics': { en: 'Analytics', vi: 'Thống kê' },
  '/messages': { en: 'Messages', vi: 'Tin nhắn' },
  '/settings': { en: 'Settings', vi: 'Cài đặt' },
}

export function Header() {
  const { theme, toggleTheme, language, toggleLanguage, setMobileMenuOpen } = useAppStore()
  const location = useLocation()

  const [userInfo, setUserInfo] = useState({
    full_name: 'Đang tải...',
    role: 'Nhân viên'
  })

  useEffect(() => {
    fetch('http://localhost/quanly-log/php/get-user.php', {
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setUserInfo({
            full_name: data.full_name,
            role: data.role
          })
        }
      })
      .catch(err => console.error("Lỗi lấy thông tin user:", err))
  }, [])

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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md md:px-6 dark:border-slate-800 dark:bg-slate-950/90">
      <div className="flex items-center gap-6">
        <button 
          onClick={() => setMobileMenuOpen(true)} 
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu size={20} />
        </button>

        <h1 className="hidden text-base font-bold text-slate-900 md:block dark:text-white tracking-tight shrink-0">
          {currentTitle}
        </h1>

        <div className="relative hidden md:block w-64 lg:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input 
            type="text"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-12 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:border-indigo-500" 
            placeholder={language === 'vi' ? 'Tìm kiếm nhanh...' : 'Search...'} 
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 pointer-events-none dark:border-slate-700 dark:bg-slate-800">
            <Command size={10} /> K
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleLanguage}
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Globe size={14} className="text-indigo-500" />
          <span>{language === 'en' ? 'EN' : 'VI'}</span>
        </button>

        <button
          onClick={handleToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-all hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Chuyển chế độ Sáng / Tối"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} className="text-amber-400" />}
        </button>

        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-all hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Bell size={16} />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-950"></span>
        </button>
        
        <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3.5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-sm font-bold text-white shadow-sm ring-2 ring-indigo-500/20">
            {userInfo.full_name.charAt(0)}
          </div>
          <div className="hidden lg:block leading-tight">
            <p className="text-xs font-bold text-slate-900 dark:text-white">{userInfo.full_name}</p>
            <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">{userInfo.role}</p>
          </div>
        </div>
      </div>
    </header>
  )
}