import {
  BarChart3,
  Building2,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plane,
  PlaneTakeoff,
  UserRound,
  Settings,
  Ticket,
  Users,
  UserRoundCog,
  ChevronRight,
  Luggage,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { useState, useEffect } from 'react'
import { api } from '../../lib/api'
import { hasRequiredRole, useAuth } from '../../auth/AuthProvider'
import { ThemeToggleButton } from '../common/ThemeToggleButton'

const navigation = [
  { name: { en: 'Dashboard', vi: 'Tổng quan' }, href: '/dashboard', icon: LayoutDashboard, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Flights', vi: 'Chuyến bay' }, href: '/flights', icon: Plane, roles: ['Administrator', 'Nhân viên'], badgeKey: 'flights' },
  { name: { en: 'Aircraft', vi: 'Máy bay' }, href: '/aircraft', icon: PlaneTakeoff, roles: ['Administrator', 'Nhân viên'], badgeKey: 'aircraft' },
  { name: { en: 'Airlines', vi: 'Hãng hàng không' }, href: '/airlines', icon: Plane, roles: ['Administrator', 'Nhân viên'], badgeKey: 'airlines' },
  { name: { en: 'Infrastructure', vi: 'Hạ tầng & Cổng' }, href: '/infrastructure', icon: Building2, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Tickets & Check-in', vi: 'Vé & Check-in' }, href: '/tickets', icon: Ticket, roles: ['Administrator', 'Nhân viên'], badgeKey: 'tickets' },
  { name: { en: 'Baggage', vi: 'Hành lý' }, href: '/baggage', icon: Luggage, roles: ['Administrator', 'Nhân viên'], badgeKey: 'baggage' },
  { name: { en: 'Passengers', vi: 'Hành khách' }, href: '/passengers', icon: Users, roles: ['Administrator'], badgeKey: 'passengers' },
  { name: { en: 'Customer Accounts', vi: 'Tài khoản khách' }, href: '/customer-accounts', icon: UserRound, roles: ['Administrator'], badgeKey: 'customerAccounts' },
  { name: { en: 'Analytics', vi: 'Thống kê' }, href: '/analytics', icon: BarChart3, roles: ['Administrator'], badgeKey: null },
  { name: { en: 'Employee Accounts', vi: 'Quản lý tài khoản của nhân viên' }, href: '/staff', icon: UserRoundCog, roles: ['Administrator'], badgeKey: 'staff' },
  { name: { en: 'Announcements & Dispatch', vi: 'Thông báo & Điều phối' }, href: '/messages', icon: MessageSquare, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Settings', vi: 'Cài đặt' }, href: '/settings', icon: Settings, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
]

export function Sidebar() {
  const { theme, toggleTheme, language, addToast, mobileMenuOpen, setMobileMenuOpen } = useAppStore()
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true')
  const [counts, setCounts] = useState<{
    flights?: number
    tickets?: number
    passengers?: number
    aircraft?: number
    airlines?: number
    baggage?: number
    customerAccounts?: number
    staff?: number
  }>({})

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
        const flights = data.data
        if (data.status !== 'success' || !Array.isArray(flights)) throw new Error('API không trả về danh sách chuyến bay hợp lệ.')
        setCounts((current) => ({ ...current, flights: flights.length }))
      })
      .catch(err => console.error('Lỗi lấy số chuyến bay sidebar:', err))

    api.get<{ status: string; data?: { aircraft?: unknown[] } }>('/aircraft_api.php')
      .then(({ data }) => {
        const aircraft = data.data?.aircraft
        if (data.status !== 'success' || !Array.isArray(aircraft)) throw new Error('API không trả về danh sách máy bay hợp lệ.')
        setCounts((current) => ({ ...current, aircraft: aircraft.length }))
      })
      .catch(err => console.error('Lỗi lấy số máy bay sidebar:', err))

    api.get<{ status: string; data?: unknown[] }>('/airline_api.php')
      .then(({ data }) => {
        const airlines = data.data
        if (data.status !== 'success' || !Array.isArray(airlines)) throw new Error('API không trả về danh sách hãng hàng không hợp lệ.')
        setCounts((current) => ({ ...current, airlines: airlines.length }))
      })
      .catch(err => console.error('Lỗi lấy số hãng hàng không sidebar:', err))

    api.get<{ status: string; data?: unknown[] }>('/baggage_api.php')
      .then(({ data }) => {
        const baggage = data.data
        if (data.status !== 'success' || !Array.isArray(baggage)) throw new Error('API không trả về danh sách hành lý hợp lệ.')
        setCounts((current) => ({ ...current, baggage: baggage.length }))
      })
      .catch(err => console.error('Lỗi lấy số bản ghi hành lý sidebar:', err))

    if (hasRequiredRole(user?.role, 'Administrator')) {
      api.get<{ status: string; data?: unknown[] }>('/passenger_api.php')
        .then(({ data }) => {
          const passengers = data.data
          if (data.status !== 'success' || !Array.isArray(passengers)) throw new Error('API không trả về danh sách hành khách hợp lệ.')
          setCounts((current) => ({ ...current, passengers: passengers.length }))
        })
        .catch(err => console.error('Lỗi lấy số hành khách sidebar:', err))

      api.get<{ status: string; data?: { count?: number } }>('/customer_auth_api.php?action=admin_count')
        .then(({ data }) => {
          const count = data.data?.count
          if (data.status !== 'success' || typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
            throw new Error('API không trả về số lượng tài khoản khách hợp lệ.')
          }
          setCounts((current) => ({ ...current, customerAccounts: count }))
        })
        .catch(err => console.error('Lỗi lấy số tài khoản khách sidebar:', err))

      api.get<{ status: string; data?: { staff?: unknown[]; accounts?: unknown[] } }>('/staff_api.php')
        .then(({ data }) => {
          const staff = data.data?.staff
          const accounts = data.data?.accounts
          if (data.status !== 'success' || !Array.isArray(staff) || !Array.isArray(accounts)) {
            throw new Error('API không trả về danh sách nhân sự hợp lệ.')
          }
          setCounts((current) => ({ ...current, staff: staff.length }))
        })
        .catch(err => console.error('Lỗi lấy số nhân sự sidebar:', err))
    }

    api.get<{ status: string; data?: unknown[] }>('/ticket_api.php')
      .then(({ data }) => {
        const tickets = data.data
        if (data.status !== 'success' || !Array.isArray(tickets)) throw new Error('API không trả về danh sách vé hợp lệ.')
        setCounts((current) => ({ ...current, tickets: tickets.length }))
      })
      .catch(err => console.error('Lỗi lấy số vé sidebar:', err))

    return () => {
      window.removeEventListener('store_name_updated', handleAirportNameUpdate)
      window.removeEventListener('storage', handleAirportNameUpdate)
    }
  }, [user?.role])

  const filteredNavigation = navigation.filter(item => {
    return user !== null && item.roles.some(role => hasRequiredRole(user.role, role as 'Administrator' | 'Nhân viên'))
  })

  const handleLogout = async () => {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Không thể đăng xuất khỏi máy chủ.', 'error')
    }
  }

  const toggleCollapsed = () => {
    setIsCollapsed((current) => {
      const next = !current
      localStorage.setItem('sidebar_collapsed', String(next))
      return next
    })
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
    <aside className={`fixed inset-y-0 left-0 z-50 isolate flex h-full w-64 shrink-0 flex-col overflow-hidden border-r border-sky-200 bg-white text-slate-700 shadow-sm transition-all duration-200 md:relative md:inset-auto md:z-auto md:translate-x-0 dark:border-white/[0.08] dark:bg-gradient-to-b dark:from-[#101421] dark:via-[#111624] dark:to-[#151722] dark:text-slate-300 select-none ${
      isCollapsed ? 'md:w-20' : 'md:w-64'
    } ${
      mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-20 h-56 w-56 rounded-full bg-sky-500/[0.04] blur-3xl dark:bg-[#d8754e]/[0.08]" />
        <div className="absolute -bottom-28 -right-24 h-64 w-64 rounded-full bg-cyan-500/[0.05] blur-3xl dark:bg-[#c9a66b]/[0.05]" />
        <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(#7dd3fc_0.7px,transparent_0.7px)] [background-size:20px_20px] dark:opacity-[0.08] dark:[background-image:radial-gradient(#d5b9a2_0.7px,transparent_0.7px)]" />
      </div>
      {/* Brand Header */}
      <div className={`relative z-10 flex h-16 shrink-0 items-center border-b border-sky-200 bg-white px-5 dark:border-white/[0.08] dark:bg-white/[0.015] ${isCollapsed ? 'justify-center md:px-2' : 'justify-between'}`}>
        <div className={`flex min-w-0 items-center gap-3 ${isCollapsed ? 'md:flex-1 md:justify-center md:gap-0' : ''}`}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-600 via-sky-500 to-cyan-500 text-white font-bold text-base shadow-md shadow-sky-700/25 ring-1 ring-white/30 dark:from-[#bd5b3b] dark:via-[#d8754e] dark:to-[#c9a66b] dark:shadow-[#9c5137]/25">
            ✈
          </div>
          <div className={`flex flex-col ${isCollapsed ? 'md:hidden' : ''}`}>
            <span className="max-w-[140px] truncate text-sm font-bold tracking-tight text-slate-900 dark:text-[#f5efe5]" title={airportName}>
              {airportName}
            </span>
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"></span>
              {language === 'vi' ? 'Hệ thống Quản lý' : 'Management System'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={isCollapsed
            ? (language === 'vi' ? 'Mở rộng thanh bên' : 'Expand sidebar')
            : (language === 'vi' ? 'Thu gọn thanh bên' : 'Collapse sidebar')}
          aria-expanded={!isCollapsed}
          title={isCollapsed
            ? (language === 'vi' ? 'Mở rộng thanh bên' : 'Expand sidebar')
            : (language === 'vi' ? 'Thu gọn thanh bên' : 'Collapse sidebar')}
          className={`hidden shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-700 md:flex dark:text-slate-400 dark:hover:bg-white/[0.07] dark:hover:text-[#e79070] ${isCollapsed ? 'h-6 w-6' : 'h-8 w-8'}`}
        >
          {isCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      {/* Menu chính */}
      <div className={`relative z-10 flex-1 space-y-6 overflow-y-auto ${isCollapsed ? 'p-2 md:px-2' : 'p-3.5'}`}>
        <div>
          <p className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500 ${isCollapsed ? 'md:hidden' : ''}`}>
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
                  title={isCollapsed ? itemName : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      isCollapsed ? 'md:justify-center md:px-0' : ''
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-sky-100 via-sky-50 to-white font-bold text-sky-700 shadow-sm ring-1 ring-sky-200/70 dark:from-sky-500/20 dark:via-sky-500/10 dark:to-white/[0.025] dark:text-sky-200 dark:ring-sky-400/20'
                        : 'text-slate-600 hover:bg-white/80 hover:text-slate-900 hover:shadow-sm dark:text-slate-300 dark:hover:bg-white/[0.055] dark:hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className={`flex items-center gap-3 ${isCollapsed ? 'md:justify-center' : ''}`}>
                        <Icon size={18} className={`transition-colors ${
                          isActive
                            ? 'text-sky-600 dark:text-white'
                            : 'text-slate-400 group-hover:text-sky-700 dark:group-hover:text-[#e79070]'
                        }`} />
                        <span className={isCollapsed ? 'md:hidden' : ''}>{itemName}</span>
                      </div>
                      
                      {badgeValue !== null && !isCollapsed && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? 'bg-sky-200/70 text-sky-800 dark:bg-sky-400/20 dark:text-sky-100'
                            : badgeValue === 'NEW'
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30'
                              : 'bg-slate-100 text-slate-500 dark:bg-white/[0.07] dark:text-slate-400'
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
      <div className={`relative z-10 border-t border-[#e8dfd6] bg-white/45 backdrop-blur-sm dark:border-white/[0.08] dark:bg-black/10 ${isCollapsed ? 'p-2 md:px-2' : 'p-3.5'}`}>
        <div className="mb-2 flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 md:hidden dark:text-slate-300">
          <span>{language === 'vi' ? 'Chế độ sáng / tối' : 'Light / dark mode'}</span>
          <ThemeToggleButton
            theme={theme}
            onToggle={toggleTheme}
            ariaLabel={language === 'vi' ? 'Chuyển chế độ Sáng / Tối' : 'Toggle light / dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-white text-slate-600 shadow-sm transition-all hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:border-[#c9a66b]/40 dark:hover:bg-white/[0.08]"
          />
        </div>
        <button
          onClick={handleLogout}
          type="button"
          title={isCollapsed ? (language === 'vi' ? 'Đăng xuất' : 'Logout') : undefined}
          className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 ${isCollapsed ? 'md:justify-center md:px-0' : ''}`}
        >
          <div className={`flex items-center gap-3 ${isCollapsed ? 'md:justify-center' : ''}`}>
            <LogOut size={18} className="transition-transform group-hover:-translate-x-0.5" />
            <span className={isCollapsed ? 'md:hidden' : ''}>{language === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
          </div>
          <ChevronRight size={14} className={`opacity-50 group-hover:opacity-100 ${isCollapsed ? 'md:hidden' : ''}`} />
        </button>
      </div>
    </aside>
    </>
  )
}