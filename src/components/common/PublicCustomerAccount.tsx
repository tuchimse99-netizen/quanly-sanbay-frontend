import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, CUSTOMER_ACCESS_TOKEN_KEY } from '../../lib/api'

export type CustomerAccount = {
  id: number
  full_name: string
  email: string
  phone: string
}

export type CustomerPassengerProfile = {
  id: number
  ho_ten: string
  cccd_passport: string
  quoc_tich: string
  ngay_sinh: string
  gioi_tinh: 'Nam' | 'Nu' | 'Khac'
  loai_giay_to: 'CCCD' | 'Passport'
}

type CustomerAuthResponse = {
  status: 'success' | 'error'
  data?: {
    customer: CustomerAccount
    profiles: CustomerPassengerProfile[]
  }
  message?: string
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Không thể xử lý yêu cầu tài khoản.'
}

export function PublicCustomerAccount({
  isEnglish,
  onAuthenticated,
  onSignedOut,
}: {
  isEnglish: boolean
  onAuthenticated: (customer: CustomerAccount, profiles: CustomerPassengerProfile[]) => void
  onSignedOut: () => void
}) {
  const [customer, setCustomer] = useState<CustomerAccount | null>(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = sessionStorage.getItem(CUSTOMER_ACCESS_TOKEN_KEY)
    if (!token) {
      setIsCheckingSession(false)
      return
    }

    let active = true
    api.get<CustomerAuthResponse>('/customer_auth_api.php?action=me')
      .then(({ data }) => {
        if (data.status !== 'success' || !data.data?.customer || !Array.isArray(data.data.profiles)) {
          throw new Error(data.message || 'Phản hồi tài khoản khách không hợp lệ.')
        }
        if (active) {
          setCustomer(data.data.customer)
          onAuthenticated(data.data.customer, data.data.profiles)
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
          sessionStorage.removeItem(CUSTOMER_ACCESS_TOKEN_KEY)
          return
        }
        setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setIsCheckingSession(false)
      })

    return () => { active = false }
  }, [])

  const signOut = async () => {
    setError('')
    try {
      await api.post('/customer_auth_api.php?action=logout')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      sessionStorage.removeItem(CUSTOMER_ACCESS_TOKEN_KEY)
      setCustomer(null)
      onSignedOut()
    }
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        {isCheckingSession ? (
          <span className="px-2 text-xs text-slate-500" role="status">{isEnglish ? 'Checking account…' : 'Đang kiểm tra tài khoản…'}</span>
        ) : customer ? (
          <>
            <span className="hidden max-w-32 truncate text-xs font-semibold text-slate-700 dark:text-slate-200 sm:block" title={customer.full_name}>
              {customer.full_name}
            </span>
            <Link to="/tai-khoan" className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.08]">
              {isEnglish ? 'Profile' : 'Hồ sơ'}
            </Link>
            <button type="button" onClick={() => void signOut()} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.08]">
              {isEnglish ? 'Sign out' : 'Đăng xuất'}
            </button>
          </>
        ) : (
          <>
            <Link to="/tai-khoan?mode=login" className="rounded-lg bg-[#bd5b3b] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#a84e33]">
              {isEnglish ? 'Log in' : 'Đăng nhập'}
            </Link>
            <Link to="/tai-khoan?mode=register" className="rounded-lg bg-[#bd5b3b] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#a84e33]">
              {isEnglish ? 'Sign up' : 'Đăng ký'}
            </Link>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="absolute right-4 top-16 z-50 max-w-sm rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-rose-700 shadow-lg dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300">
          {error}
        </p>
      )}
    </>
  )
}
