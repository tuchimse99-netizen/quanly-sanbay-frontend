import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import axios from 'axios'
import { api } from '../lib/api'

export type UserRole = 'Administrator' | 'Nhân viên'

export interface AuthUser {
  id: number
  username: string
  full_name: string
  email: string
  role: UserRole
}

interface AuthContextValue {
  user: AuthUser | null
  status: 'loading' | 'authenticated' | 'unauthenticated' | 'error'
  error: string
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  updateUser: (update: Partial<Pick<AuthUser, 'full_name' | 'email'>>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthContextValue['status']>('loading')
  const [error, setError] = useState('')

  const refresh = async () => {
    setStatus('loading')
    setError('')
    try {
      const { data } = await api.get<{ status: string; user: AuthUser }>('/auth_api.php?action=me')
      if (data.status !== 'success' || !data.user) {
        throw new Error('Phản hồi xác thực không hợp lệ.')
      }
      setUser(data.user)
      setStatus('authenticated')
    } catch (requestError) {
      setUser(null)
      if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
        setStatus('unauthenticated')
      } else {
        setStatus('error')
        setError(getErrorMessage(requestError))
      }
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  const signIn = async (username: string, password: string) => {
    const { data } = await api.post<{ status: string; user: AuthUser; message?: string }>(
      '/auth_api.php?action=login',
      { username, password },
    )
    if (data.status !== 'success' || !data.user) {
      throw new Error(data.message || 'Đăng nhập thất bại.')
    }
    setUser(data.user)
    setError('')
    setStatus('authenticated')
  }

  const signOut = async () => {
    await api.post('/auth_api.php?action=logout')
    setUser(null)
    setStatus('unauthenticated')
  }

  const updateUser = (update: Partial<Pick<AuthUser, 'full_name' | 'email'>>) => {
    setUser((current) => current ? { ...current, ...update } : current)
  }

  return (
    <AuthContext.Provider value={{ user, status, error, signIn, signOut, refresh, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.')
  }
  return context
}

export function RequireAuth() {
  const { status, error, refresh } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <div className="p-8 text-center text-sm text-slate-500">Đang kiểm tra phiên đăng nhập...</div>
  }
  if (status === 'error') {
    return (
      <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-soft dark:border-rose-900 dark:bg-slate-900">
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
        <button type="button" onClick={() => void refresh()} className="mt-4 text-sm font-semibold text-brand-600 hover:underline">
          Thử kết nối lại
        </button>
      </div>
    )
  }
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

export function RequireRole({ role }: { role: UserRole }) {
  const { user } = useAuth()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return user.role === role
    ? <Outlet />
    : <Navigate to="/dashboard" replace />
}
