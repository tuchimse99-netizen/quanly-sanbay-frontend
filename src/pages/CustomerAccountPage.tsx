import axios from 'axios'
import { ArrowLeft, Plane } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, CUSTOMER_ACCESS_TOKEN_KEY } from '../lib/api'
import { useAppStore } from '../store/useAppStore'
import type { CustomerAccount, CustomerPassengerProfile } from '../components/common/PublicCustomerAccount'

type AccountMode = 'login' | 'register'
type PassengerProfileForm = Omit<CustomerPassengerProfile, 'id'>

type CustomerAuthResponse = {
  status: 'success' | 'error'
  data?: {
    customer: CustomerAccount
    profiles: CustomerPassengerProfile[]
    access_token?: string
  }
  message?: string
}

type CustomerProfilesResponse = {
  status: 'success' | 'error'
  data?: { profiles: CustomerPassengerProfile[] }
  message?: string
}

function passengerProfileForm(profile: CustomerPassengerProfile | undefined, fullName: string): PassengerProfileForm {
  return {
    ho_ten: profile?.ho_ten ?? fullName,
    cccd_passport: profile?.loai_giay_to === 'CCCD' ? profile.cccd_passport : '',
    quoc_tich: profile?.quoc_tich ?? 'Việt Nam',
    ngay_sinh: profile?.ngay_sinh ?? '',
    gioi_tinh: profile?.gioi_tinh ?? 'Nam',
    loai_giay_to: 'CCCD',
  }
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Không thể xử lý yêu cầu tài khoản.'
}

export function CustomerAccountPage() {
  const [searchParams] = useSearchParams()
  const mode: AccountMode = searchParams.get('mode') === 'register' ? 'register' : 'login'
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const [customer, setCustomer] = useState<CustomerAccount | null>(null)
  const [profiles, setProfiles] = useState<CustomerPassengerProfile[]>([])
  const [profile, setProfile] = useState<PassengerProfileForm>(passengerProfileForm(undefined, ''))
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [error, setError] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSaved, setProfileSaved] = useState(false)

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
          setProfiles(data.data.profiles)
          setProfile(passengerProfileForm(data.data.profiles[0], data.data.customer.full_name))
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

  const submitAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setError('')
    setIsSubmitting(true)

    try {
      const requestData = mode === 'login'
        ? { identifier: identifier.trim(), password }
        : {
          full_name: fullName.trim(),
          phone,
          email: email.trim(),
          password,
        }
      const { data } = await api.post<CustomerAuthResponse>(
        `/customer_auth_api.php?action=${mode}`,
        requestData,
      )
      if (
        data.status !== 'success'
        || !data.data?.customer
        || !data.data.access_token
        || !Array.isArray(data.data.profiles)
      ) {
        throw new Error(data.message || 'Không thể xác thực tài khoản khách.')
      }

      sessionStorage.setItem(CUSTOMER_ACCESS_TOKEN_KEY, data.data.access_token)
      setCustomer(data.data.customer)
      setProfiles(data.data.profiles)
      setProfile(passengerProfileForm(data.data.profiles[0], data.data.customer.full_name))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const savePassengerProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!customer || isSavingProfile) return
    setProfileError('')
    setProfileSaved(false)
    setIsSavingProfile(true)

    try {
      const { data } = await api.post<CustomerProfilesResponse>(
        '/customer_auth_api.php?action=profiles',
        {
          ...(profiles[0] ? { id: profiles[0].id } : {}),
          ...profile,
        },
      )
      if (data.status !== 'success' || !Array.isArray(data.data?.profiles) || data.data.profiles.length === 0) {
        throw new Error(data.message || 'Không thể lưu hồ sơ hành khách.')
      }

      setProfiles(data.data.profiles)
      setProfile(passengerProfileForm(data.data.profiles[0], customer.full_name))
      setProfileSaved(true)
    } catch (requestError) {
      setProfileError(getErrorMessage(requestError))
    } finally {
      setIsSavingProfile(false)
    }
  }

  const fieldClassName = 'mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#bd5b3b] focus:ring-2 focus:ring-[#bd5b3b]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
  const isLogin = mode === 'login'
  const today = new Date()
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset())

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 dark:bg-slate-950">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-slate-900 shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:text-white">
        <div className="mb-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#bd5b3b] text-white">
            <Plane size={26} />
          </div>
          <h1 className="mt-4 text-2xl font-bold">{isEnglish ? '5AE Airport' : '5AE Sân Bay'}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {customer
              ? (isEnglish ? 'Your personal passenger profile' : 'Thông tin cá nhân hành khách')
              : isLogin
                ? (isEnglish ? 'Sign in to your passenger account' : 'Đăng nhập tài khoản hành khách')
                : (isEnglish ? 'Create your passenger account' : 'Tạo tài khoản hành khách')}
          </p>
        </div>

        {isCheckingSession ? (
          <p role="status" className="py-4 text-center text-sm text-slate-500">
            {isEnglish ? 'Checking your account…' : 'Đang kiểm tra tài khoản…'}
          </p>
        ) : customer ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <h2 className="text-sm font-bold">{isEnglish ? 'Account contact details' : 'Thông tin liên hệ tài khoản'}</h2>
              <p className="mt-2 text-sm">{customer.full_name}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{customer.email} · {customer.phone}</p>
            </section>

            <section>
              <h2 className="text-lg font-bold">{isEnglish ? 'Primary passenger details' : 'Thông tin hành khách chính'}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isEnglish
                  ? 'Save your details here to prefill passenger 1 on future bookings, including group bookings.'
                  : 'Lưu thông tin tại đây để tự điền cho hành khách 1 ở những lần đặt vé sau, kể cả đặt vé nhóm.'}
              </p>

              <form onSubmit={savePassengerProfile} className="mt-4 space-y-4">
                {profileError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{profileError}</p>}
                {profileSaved && (
                  <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    {isEnglish ? 'Passenger profile saved.' : 'Đã lưu hồ sơ hành khách.'}
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium sm:col-span-2">
                    {isEnglish ? 'Full name as shown on ID' : 'Họ và tên trên CCCD'}
                    <input
                      disabled={isSavingProfile}
                      required
                      maxLength={100}
                      autoComplete="name"
                      value={profile.ho_ten}
                      onChange={(event) => { setProfileSaved(false); setProfile((current) => ({ ...current, ho_ten: event.target.value })) }}
                      className={fieldClassName}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'Date of birth' : 'Ngày sinh'}
                    <input
                      disabled={isSavingProfile}
                      required
                      type="date"
                      max={today.toISOString().slice(0, 10)}
                      value={profile.ngay_sinh}
                      onChange={(event) => { setProfileSaved(false); setProfile((current) => ({ ...current, ngay_sinh: event.target.value })) }}
                      className={fieldClassName}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'Gender' : 'Giới tính'}
                    <select
                      disabled={isSavingProfile}
                      value={profile.gioi_tinh}
                      onChange={(event) => { setProfileSaved(false); setProfile((current) => ({ ...current, gioi_tinh: event.target.value as CustomerPassengerProfile['gioi_tinh'] })) }}
                      className={fieldClassName}
                    >
                      <option value="Nam">{isEnglish ? 'Male' : 'Nam'}</option>
                      <option value="Nu">{isEnglish ? 'Female' : 'Nữ'}</option>
                      <option value="Khac">{isEnglish ? 'Other' : 'Khác'}</option>
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'Document type' : 'Loại giấy tờ'}
                    <input readOnly value={isEnglish ? 'National ID (CCCD)' : 'CCCD'} className={`${fieldClassName} bg-slate-100 dark:bg-slate-700`} />
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'National ID number' : 'Số CCCD'}
                    <input
                      disabled={isSavingProfile}
                      required
                      maxLength={30}
                      autoComplete="off"
                      value={profile.cccd_passport}
                      onChange={(event) => { setProfileSaved(false); setProfile((current) => ({ ...current, cccd_passport: event.target.value })) }}
                      className={fieldClassName}
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    {isEnglish ? 'Nationality' : 'Quốc tịch'}
                    <input
                      disabled={isSavingProfile}
                      required
                      maxLength={80}
                      autoComplete="country-name"
                      value={profile.quoc_tich}
                      onChange={(event) => { setProfileSaved(false); setProfile((current) => ({ ...current, quoc_tich: event.target.value })) }}
                      className={fieldClassName}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-[#bd5b3b] px-4 text-sm font-semibold text-white transition hover:bg-[#a84e33] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingProfile
                    ? (isEnglish ? 'Saving…' : 'Đang lưu…')
                    : (isEnglish ? 'Save passenger profile' : 'Lưu hồ sơ hành khách')}
                </button>
              </form>
            </section>
          </div>
        ) : (
          <form onSubmit={submitAccount} className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}

            {isLogin ? (
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {isEnglish ? 'Phone number or email' : 'Số điện thoại hoặc email'}
                <input
                  disabled={isSavingProfile}
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  className={fieldClassName}
                />
              </label>
            ) : (
              <>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  {isEnglish ? 'Full name' : 'Họ và tên'}
                  <input required maxLength={100} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className={fieldClassName} />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  {isEnglish ? 'Phone number' : 'Số điện thoại'}
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    pattern="[0-9]{10}"
                    title={isEnglish ? 'Enter exactly 10 digits.' : 'Vui lòng nhập đúng 10 chữ số.'}
                    maxLength={10}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                    className={fieldClassName}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  {isEnglish ? 'Email' : 'Email'}
                  <input required type="email" maxLength={100} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClassName} />
                </label>
              </>
            )}

            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {isEnglish ? 'Password' : 'Mật khẩu'}
              <input
                required
                type="password"
                minLength={isLogin ? undefined : 8}
                maxLength={200}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={fieldClassName}
              />
              {!isLogin && (
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                  {isEnglish ? 'Use at least 8 characters.' : 'Mật khẩu cần tối thiểu 8 ký tự.'}
                </span>
              )}
            </label>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[#bd5b3b] px-4 text-sm font-semibold text-white transition hover:bg-[#a84e33] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? (isEnglish ? 'Please wait…' : 'Vui lòng chờ…')
                : isLogin
                  ? (isEnglish ? 'Log in' : 'Đăng nhập')
                  : (isEnglish ? 'Create account' : 'Tạo tài khoản')}
            </button>
          </form>
        )}

        {!isCheckingSession && !customer && (
          <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
            {isLogin
              ? (isEnglish ? 'New here?' : 'Chưa có tài khoản?')
              : (isEnglish ? 'Already have an account?' : 'Đã có tài khoản?')}{' '}
            <Link
              to={`/tai-khoan?mode=${isLogin ? 'register' : 'login'}`}
              className="font-semibold text-[#a95034] hover:text-[#873d28] dark:text-[#e79070] dark:hover:text-[#f1ae93]"
            >
              {isLogin
                ? (isEnglish ? 'Sign up' : 'Đăng ký')
                : (isEnglish ? 'Log in' : 'Đăng nhập')}
            </Link>
          </p>
        )}

        <Link to="/dat-ve" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-white">
          <ArrowLeft size={16} />
          {isEnglish ? 'Back to flight booking' : 'Quay lại trang đặt vé'}
        </Link>
      </section>
    </main>
  )
}
