import {
  BarChart3,
  Building2,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plane,
  Settings,
  Ticket,
  Users,
  UserRoundCog,
  ChevronRight,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'
import { useAuth } from '../../auth/AuthProvider'

const navigation = [
  { name: { en: 'Dashboard', vi: 'Tổng quan' }, href: '/dashboard', icon: LayoutDashboard, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Flights', vi: 'Chuyến bay' }, href: '/flights', icon: Plane, roles: ['Administrator', 'Nhân viên'], badgeKey: 'flights' },
  { name: { en: 'Infrastructure', vi: 'Hạ tầng & Cổng' }, href: '/infrastructure', icon: Building2, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Tickets & Check-in', vi: 'Vé & Check-in' }, href: '/tickets', icon: Ticket, roles: ['Administrator', 'Nhân viên'], badgeKey: 'tickets' },
  { name: { en: 'Passengers', vi: 'Hành khách' }, href: '/passengers', icon: Users, roles: ['Administrator', 'Nhân viên'], badgeKey: 'passengers' },
  { name: { en: 'Analytics', vi: 'Thống kê' }, href: '/analytics', icon: BarChart3, roles: ['Administrator'], badgeKey: null },
  { name: { en: 'Personnel', vi: 'Nhân sự' }, href: '/staff', icon: UserRoundCog, roles: ['Administrator'], badgeKey: null },
  { name: { en: 'Announcements & Dispatch', vi: 'Thông báo & Điều phối' }, href: '/messages', icon: MessageSquare, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Settings', vi: 'Cài đặt' }, href: '/settings', icon: Settings, roles: ['Administrator'], badgeKey: null },
]

export function Sidebar() {
  const { language, addToast, mobileMenuOpen, setMobileMenuOpen } = useAppStore()
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [counts, setCounts] = useState<{ flights?: number; tickets?: number; passengers?: number }>({})

  // State quản lý Tên Sân bay động
  const [airportName, setAirportName] = useState<string>(() => {
    return localStorage.getItem('store_name') || 'HAN AIRPORT'
  })

  useEffect(() => {
    const handleAirportNameUpdate = () => {
      const savedName = localStorage.getItem('store_name')
      if (savedName) {
        setAirportName(savedName)
      }
    }

    window.addEventListener('store_name_updated', handleAirportNameUpdate)
    window.addEventListener('storage', handleAirportNameUpdate)

    api.get<{ status: string; data?: unknown[] }>('/flight_api.php')
      .then(({ data }) => {
        if (data.status === 'success' && Array.isArray(data.data)) {
          setCounts((current) => ({ ...current, flights: data.data!.length }))
        }
      })
      .catch(err => console.error('Lỗi lấy số chuyến bay sidebar:', err))

    api.get<{ status: string; data?: unknown[] }>('/passenger_api.php')
      .then(({ data }) => {
        if (data.status === 'success' && Array.isArray(data.data)) {
          setCounts((current) => ({ ...current, passengers: data.data!.length }))
        }
      })
      .catch(err => console.error('Lỗi lấy số hành khách sidebar:', err))

    api.get<{ status: string; data?: unknown[] }>('/ticket_api.php')
      .then(({ data }) => {
        if (data.status === 'success' && Array.isArray(data.data)) {
          setCounts((current) => ({ ...current, tickets: data.data!.length }))
        }
      })
      .catch(err => console.error('Lỗi lấy số vé sidebar:', err))

    return () => {
      window.removeEventListener('store_name_updated', handleAirportNameUpdate)
      window.removeEventListener('storage', handleAirportNameUpdate)
    }
  }, [])

  const filteredNavigation = navigation.filter(item => {
    return user !== null && item.roles.includes(user.role)
  });

  const handleLogout = async () => {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Không thể đăng xuất khỏi máy chủ.', 'error')
    }
  }

  return (
    <>
    {mobileMenuOpen && (
      <button
        type="button"
        aria-label={language === 'vi' ? 'Đóng menu' : 'Close menu'}
        onClick={() => setMobileMenuOpen(false)}
        className="fixed inset-0 z-40 bg-slate-950/40 md:hidden"
      />
    )}
    <aside className={`fixed inset-y-0 left-0 z-50 flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-700 shadow-sm transition-all duration-200 md:relative md:inset-auto md:z-auto md:translate-x-0 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 select-none ${
      mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
    }`}>
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white font-bold text-base shadow-md shadow-sky-500/20">
            ✈
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-slate-900 dark:text-white text-sm tracking-tight truncate max-w-[140px]" title={airportName}>
              {airportName}
            </span>
            <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {language === 'vi' ? 'Hệ thống Quản lý' : 'Management System'}
            </span>
          </div>
        </div>
      </div>

      {/* Menu chính */}
      <div className="flex-1 space-y-6 overflow-y-auto p-3.5">
        <div>
          <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
            {language === 'vi' ? 'Menu điều hành' : 'Operations Menu'}
          </p>
          <nav className="space-y-1">
            {filteredNavigation.map((item) => {
              const Icon = item.icon
              const itemName = item.name[language]

              let badgeValue: string | number | null = null
              if (item.badgeKey && counts[item.badgeKey as keyof typeof counts] !== undefined) {
                badgeValue = counts[item.badgeKey as keyof typeof counts]!
              } else if ('staticBadge' in item && typeof item.staticBadge === 'string' && item.staticBadge) {
                badgeValue = item.staticBadge
              }

              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-sky-50 text-sky-600 font-bold dark:bg-sky-600 dark:text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon size={18} className={`transition-colors ${
                          isActive
                            ? 'text-sky-600 dark:text-white'
                            : 'text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400'
                        }`} />
                        <span>{itemName}</span>
                      </div>
                      
                      {badgeValue !== null && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/40 dark:text-white'
                            : badgeValue === 'NEW'
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {badgeValue}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Đăng xuất Footer */}
      <div className="border-t border-slate-100 p-3.5 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-900/50">
        <button
          onClick={handleLogout}
          type="button"
          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 group"
        >
          <div className="flex items-center gap-3">
            <LogOut size={18} className="transition-transform group-hover:-translate-x-0.5" />
            <span>{language === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
          </div>
          <ChevronRight size={14} className="opacity-50 group-hover:opacity-100" />
        </button>
      </div>
    </aside>
    </>
  )
}