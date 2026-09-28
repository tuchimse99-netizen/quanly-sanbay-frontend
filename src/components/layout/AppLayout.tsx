import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { ToastContainer } from '../common/ToastContainer'

export function AppLayout() {
  const { theme } = useAppStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      {/* Sidebar nằm cố định bên trái */}
      <Sidebar />

      {/* Khối bên phải chiếm phần diện tích còn lại */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>

      <ToastContainer />
    </div>
  )
}