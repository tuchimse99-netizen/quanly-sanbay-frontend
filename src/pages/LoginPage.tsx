import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Globe, Plane } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useAppStore } from '../store/useAppStore'
import { ThemeToggleButton } from '../components/common/ThemeToggleButton'

interface LocationState {
  from?: string
}

export function LoginPage() {
  const { signIn, status } = useAuth()
  const { theme, toggleTheme, language, toggleLanguage } = useAppStore()
  const isEnglish = language === 'en'
  const location = useLocation()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (status === 'authenticated') {
    return <Navigate to={(location.state as LocationState | null)?.from || '/dashboard'} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await signIn(username.trim(), password)
      navigate((location.state as LocationState | null)?.from || '/dashboard', { replace: true })
    } catch (loginError) {
      if (axios.isAxiosError<{ message?: string }>(loginError)) {
        setError(loginError.response?.data?.message || loginError.message)
      } else {
        setError(loginError instanceof Error ? loginError.message : (isEnglish ? 'Unable to sign in.' : 'Không thể đăng nhập.'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center bg-[url('/login-bg.jpg')] bg-cover bg-center bg-fixed px-4 py-10">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10"
        style={{ backgroundColor: theme === 'dark' ? 'rgba(11, 15, 25, 0.72)' : 'rgba(244, 249, 253, 0.10)' }}
      />
      <div className="relative w-full max-w-md rounded-3xl border border-sky-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isEnglish ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-200 dark:hover:bg-white/[0.08]"
          >
            <Globe size={13} className="text-sky-700 dark:text-[#e79070]" />
            <span>{isEnglish ? 'EN' : 'VI'}</span>
          </button>
          <ThemeToggleButton
            theme={theme}
            onToggle={toggleTheme}
            ariaLabel={isEnglish ? `Switch to ${theme === 'light' ? 'dark' : 'light'} mode` : `Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-white text-slate-600 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:bg-white/[0.08]"
          />
        </div>
        <div className="mb-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <Plane size={26} />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{isEnglish ? 'Airport Management' : 'Quản lý sân bay'}</h1>
          <p className="mt-1 text-sm text-slate-500">{isEnglish ? 'Sign in with your airport account' : 'Đăng nhập bằng tài khoản sân bay'}</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            {isEnglish ? 'Username' : 'Tên đăng nhập'}
            <input
              required
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            {isEnglish ? 'Password' : 'Mật khẩu'}
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#d8754e] dark:hover:bg-[#b95838]"
          >
            {isSubmitting
              ? (isEnglish ? 'Signing in...' : 'Đang đăng nhập...')
              : (isEnglish ? 'Sign in' : 'Đăng nhập')}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          {isEnglish ? 'Are you a passenger?' : 'Bạn là hành khách?'}{' '}
          <Link to="/dat-ve" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300">
            {isEnglish ? 'Request a booking' : 'Gửi yêu cầu đặt vé'}
          </Link>
        </p>
      </div>
    </main>
  )
}
