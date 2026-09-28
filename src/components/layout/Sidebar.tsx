import { 
  BarChart3, 
  FolderKanban, 
  LayoutDashboard, 
  LogOut, 
  MessageSquare, 
  Package, 
  Settings, 
  ShoppingBag, 
  Users,
  ChevronRight
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { useState, useEffect } from 'react'

const navigation = [
  { name: { en: 'Dashboard', vi: 'Tổng quan' }, href: '/dashboard', icon: LayoutDashboard, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Products', vi: 'Sản phẩm' }, href: '/products', icon: Package, roles: ['Administrator', 'Nhân viên'], badgeKey: 'products' },
  { name: { en: 'Categories', vi: 'Danh mục' }, href: '/categories', icon: FolderKanban, roles: ['Administrator', 'Nhân viên'], badgeKey: null },
  { name: { en: 'Orders', vi: 'Đơn hàng' }, href: '/orders', icon: ShoppingBag, roles: ['Administrator', 'Nhân viên'], badgeKey: 'orders' },
  { name: { en: 'Customers', vi: 'Khách hàng' }, href: '/customers', icon: Users, roles: ['Administrator', 'Nhân viên'], badgeKey: 'customers' },
  { name: { en: 'Analytics', vi: 'Thống kê' }, href: '/analytics', icon: BarChart3, roles: ['Administrator'], badgeKey: null },
  { name: { en: 'Messages', vi: 'Tin nhắn' }, href: '/messages', icon: MessageSquare, roles: ['Administrator', 'Nhân viên'], staticBadge: 'NEW' },
  { name: { en: 'Settings', vi: 'Cài đặt' }, href: '/settings', icon: Settings, roles: ['Administrator'], badgeKey: null },
]

export function Sidebar() {
  const { language } = useAppStore()
  const [userRole, setUserRole] = useState('Nhân viên')
  const [counts, setCounts] = useState<{ products?: number; orders?: number; customers?: number }>({})

  // State quản lý Store Name động
  const [storeName, setStoreName] = useState<string>(() => {
    return localStorage.getItem('store_name') || 'TTUS STORE'
  })

  useEffect(() => {
    // Lắng nghe sự kiện cập nhật Store Name
    const handleStoreNameUpdate = () => {
      const savedName = localStorage.getItem('store_name')
      if (savedName) {
        setStoreName(savedName)
      }
    }

    window.addEventListener('store_name_updated', handleStoreNameUpdate)
    window.addEventListener('storage', handleStoreNameUpdate)

    // 1. Lấy thông tin Role của user
    fetch('http://localhost/quanly-log/php/get-user.php', {
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setUserRole(data.role)
        }
      })
      .catch(err => console.error("Lỗi lấy role sidebar:", err))

    // 2. Lấy số đếm thực tế (Sản phẩm, Đơn hàng, Khách hàng) từ DB
    fetch('http://localhost/quanly-log/php/get-counts.php', {
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setCounts(data.data)
        }
      })
      .catch(err => console.error("Lỗi lấy số liệu badge sidebar:", err))

    return () => {
      window.removeEventListener('store_name_updated', handleStoreNameUpdate)
      window.removeEventListener('storage', handleStoreNameUpdate)
    }
  }, [])

  const filteredNavigation = navigation.filter(item => item.roles.includes(userRole))

  const handleLogout = () => {
    window.location.href = 'http://localhost/quanly-log/php/logout.php'
  }

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 select-none shadow-sm transition-colors duration-200">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-bold text-base shadow-md shadow-indigo-500/20">
            Q
          </div>
          <div className="flex flex-col">
            {/* Hiển thị Store Name động từ State */}
            <span className="font-bold text-slate-900 dark:text-white text-sm tracking-tight truncate max-w-[140px]" title={storeName}>
              {storeName}
            </span>
            <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {language === 'vi' ? 'Chi nhánh Hà Nội' : 'Hanoi Branch'}
            </span>
          </div>
        </div>
      </div>

      {/* Menu chính */}
      <div className="flex-1 space-y-6 overflow-y-auto p-3.5">
        <div>
          <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
            {language === 'vi' ? 'Menu chính' : 'Main Menu'}
          </p>
          <nav className="space-y-1">
            {filteredNavigation.map((item) => {
              const Icon = item.icon
              const itemName = item.name[language]

              let badgeValue: string | number | null = null
              if (item.badgeKey && counts[item.badgeKey as keyof typeof counts] !== undefined) {
                badgeValue = counts[item.badgeKey as keyof typeof counts]!
              } else if (item.staticBadge) {
                badgeValue = item.staticBadge
              }

              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-600 font-bold dark:bg-indigo-600 dark:text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon size={18} className={`transition-colors ${
                          isActive 
                            ? 'text-indigo-600 dark:text-white' 
                            : 'text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                        }`} />
                        <span>{itemName}</span>
                      </div>
                      
                      {badgeValue !== null && (
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          isActive 
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/40 dark:text-white' 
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
  )
}