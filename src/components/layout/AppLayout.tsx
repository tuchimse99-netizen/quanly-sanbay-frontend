import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { ToastContainer } from '../common/ToastContainer'
import { AIOperationsChat } from '../../pages/MessagesPage'

export function AppLayout() {
  const { theme, language } = useAppStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#11131d] dark:text-slate-100">
      {/* Sidebar nằm cố định bên trái */}
      <Sidebar />

      {/* Khối bên phải chiếm phần diện tích còn lại */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header />
        
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-[#faf8f5] via-[#f3f4f6] to-[#f8f3ee] p-4 md:p-6 lg:p-8 dark:from-[#11131d] dark:via-[#151621] dark:to-[#11131d]">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>

      <ToastContainer />
      <AIOperationsChat language={language} />
    </div>
  )
}