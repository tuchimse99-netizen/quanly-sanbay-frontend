import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { Bell, CheckCircle2, Eye, EyeOff, Lock, Palette, Save, Settings as SettingsIcon, User } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { useAppStore } from '../store/useAppStore'
import { api } from '../lib/api'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'

const tabs = [
  { id: 'general', label: { en: 'General', vi: 'Chung' }, icon: SettingsIcon },
  { id: 'profile', label: { en: 'Profile', vi: 'Hồ sơ' }, icon: User },
  { id: 'security', label: { en: 'Security', vi: 'Bảo mật' }, icon: Lock },
  { id: 'notifications', label: { en: 'Notifications', vi: 'Thông báo' }, icon: Bell },
  { id: 'appearance', label: { en: 'Appearance', vi: 'Giao diện' }, icon: Palette },
]

interface ApiResult {
  status: 'success' | 'error'
  message?: string
  data?: Record<string, string>
}

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResult>(error)) {
    return error.response?.data?.message || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

function PasswordField({
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  visible: boolean
  onToggleVisibility: () => void
  autoComplete: string
}) {
  return (
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      <span className="relative mt-1 block">
        <input
          required
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 pr-11 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={onToggleVisibility}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </label>
  )
}

export function SettingsPage() {
  const { theme, setTheme, addToast, language } = useAppStore()
  const { user, updateUser } = useAuth()
  const canManageGeneral = hasRequiredRole(user?.role, 'Administrator')
  const isVietnamese = language === 'vi'
  const [tab, setTab] = useState(() => canManageGeneral ? 'general' : 'profile')
  const [storeName, setStoreName] = useState('')
  const [email, setEmail] = useState('')
  const [profileName, setProfileName] = useState('')
  const [profileRole, setProfileRole] = useState('')
  const [profileEmail, setProfileEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordVisibility, setPasswordVisibility] = useState([false, false, false])
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const copy = isVietnamese
    ? {
        title: 'Cài đặt',
        description: 'Quản lý thông tin sân bay, tài khoản và giao diện hệ thống.',
        loading: 'Đang tải cài đặt...',
        generalTitle: 'Cài đặt chung',
        generalDesc: 'Thông tin nhận diện và liên hệ của sân bay.',
        airportName: 'Tên sân bay',
        adminEmail: 'Email liên hệ quản trị',
        saveChanges: 'Lưu thay đổi',
        profileTitle: 'Hồ sơ tài khoản',
        profileDesc: 'Cập nhật thông tin hồ sơ của bạn.',
        fullName: 'Họ và tên',
        role: 'Vai trò',
        profileEmail: 'Email hồ sơ',
        saveProfile: 'Lưu hồ sơ',
        securityTitle: 'Bảo mật tài khoản',
        securityDesc: 'Đổi mật khẩu đăng nhập. Mật khẩu hiện tại được xác minh trước khi lưu.',
        currentPassword: 'Mật khẩu hiện tại',
        newPassword: 'Mật khẩu mới (ít nhất 10 ký tự)',
        confirmPassword: 'Xác nhận mật khẩu mới',
        updatePassword: 'Đổi mật khẩu',
        passwordMismatch: 'Mật khẩu mới và phần xác nhận không trùng khớp.',
        passwordChanged: 'Đổi mật khẩu thành công.',
        notificationTitle: 'Thông báo hệ thống',
        notificationDesc: 'Thông báo sân bay và điều phối nội bộ được quản lý trong mục Thông báo & Điều phối.',
        notificationLink: 'Tùy chọn email chưa hoạt động vì hệ thống hiện chưa cấu hình dịch vụ gửi email.',
        appearanceTitle: 'Giao diện',
        appearanceDesc: 'Tùy chỉnh giao diện trên thiết bị này.',
        light: 'Sáng',
        lightDesc: 'Giao diện sáng, dễ nhìn.',
        dark: 'Tối',
        darkDesc: 'Phù hợp khi làm việc trong môi trường thiếu sáng.',
        tryAgain: 'Thử tải lại',
        loadFailure: 'Không thể tải cài đặt:',
        saveFailure: 'Không thể lưu cài đặt:',
        saved: 'Đã lưu cài đặt.',
        profileSaved: 'Đã lưu hồ sơ.',
        connectionFailure: 'Không thể kết nối đến máy chủ.',
      }
    : {
        title: 'Settings',
        description: 'Manage airport details, your account, and system appearance.',
        loading: 'Loading settings...',
        generalTitle: 'General settings',
        generalDesc: 'Airport identity and contact details.',
        airportName: 'Airport name',
        adminEmail: 'Administrator contact email',
        saveChanges: 'Save changes',
        profileTitle: 'Account profile',
        profileDesc: 'Update your profile information.',
        fullName: 'Full name',
        role: 'Role',
        profileEmail: 'Profile email',
        saveProfile: 'Save profile',
        securityTitle: 'Account security',
        securityDesc: 'Change your sign-in password. Your current password is verified before saving.',
        currentPassword: 'Current password',
        newPassword: 'New password (at least 10 characters)',
        confirmPassword: 'Confirm new password',
        updatePassword: 'Change password',
        passwordMismatch: 'New password and confirmation do not match.',
        passwordChanged: 'Password changed successfully.',
        notificationTitle: 'System notifications',
        notificationDesc: 'Airport announcements and internal dispatches are managed under Announcements & Dispatch.',
        notificationLink: 'Email preferences are unavailable because an email delivery service is not configured.',
        appearanceTitle: 'Appearance',
        appearanceDesc: 'Customize the interface on this device.',
        light: 'Light',
        lightDesc: 'A clean, bright interface.',
        dark: 'Dark',
        darkDesc: 'Designed for low-light environments.',
        tryAgain: 'Retry',
        loadFailure: 'Unable to load settings:',
        saveFailure: 'Unable to save settings:',
        saved: 'Settings saved.',
        profileSaved: 'Profile saved.',
        connectionFailure: 'Unable to connect to the server.',
      }

  const loadSettings = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const [profileResponse, settingsResponse] = await Promise.all([
        api.get<ApiResult>('/profile_api.php'),
        canManageGeneral ? api.get<ApiResult>('/settings_api.php') : Promise.resolve(undefined),
      ])
      const profile = profileResponse.data

      if (profile.status !== 'success' || !profile.data) {
        throw new Error(profile.message || 'The account profile could not be loaded.')
      }

      if (settingsResponse) {
        const settings = settingsResponse.data
        if (settings.status !== 'success' || !settings.data) {
          throw new Error(settings.message || 'General settings could not be loaded.')
        }
        const name = settings.data.store_name ?? ''
        setStoreName(name)
        setEmail(settings.data.admin_email ?? '')
        if (name) {
          localStorage.setItem('store_name', name)
          window.dispatchEvent(new Event('store_name_updated'))
        }
      }

      setProfileName(profile.data.full_name ?? '')
      setProfileRole(profile.data.role ?? '')
      setProfileEmail(profile.data.email ?? '')
    } catch (error) {
      setLoadError(errorMessage(error, copy.connectionFailure))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadSettings()
  }, [canManageGeneral])

  const saveGeneral = async () => {
    if (!canManageGeneral) return
    setIsSaving(true)
    try {
      const { data: result } = await api.post<ApiResult>('/settings_api.php', {
        store_name: storeName.trim(),
        admin_email: email.trim(),
      })
      if (result.status !== 'success') {
        throw new Error(result.message || copy.saveFailure)
      }
      localStorage.setItem('store_name', storeName.trim())
      window.dispatchEvent(new Event('store_name_updated'))
      addToast(copy.saved)
    } catch (error) {
      addToast(`${copy.saveFailure} ${errorMessage(error, copy.connectionFailure)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const saveProfile = async () => {
    setIsSaving(true)
    setProfileError('')
    try {
      const { data: result } = await api.post<ApiResult>('/profile_api.php', {
        full_name: profileName.trim(),
        email: profileEmail.trim(),
      })
      if (result.status !== 'success') {
        throw new Error(result.message || copy.saveFailure)
      }
      updateUser({ full_name: profileName.trim(), email: profileEmail.trim() })
      addToast(copy.profileSaved)
    } catch (error) {
      setProfileError(errorMessage(error, copy.connectionFailure))
    } finally {
      setIsSaving(false)
    }
  }

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmPassword) {
      setPasswordError(copy.passwordMismatch)
      return
    }

    setIsSaving(true)
    try {
      const { data: result } = await api.post<ApiResult>('/password_api.php', {
        current_password: currentPassword,
        new_password: newPassword,
      })
      if (result.status !== 'success') {
        throw new Error(result.message || copy.saveFailure)
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      addToast(copy.passwordChanged)
    } catch (error) {
      setPasswordError(errorMessage(error, copy.connectionFailure))
    } finally {
      setIsSaving(false)
    }
  }

  const togglePasswordVisibility = (index: number) => {
    setPasswordVisibility((current) => current.map((visible, itemIndex) => itemIndex === index ? !visible : visible))
  }

  const inputClass = 'mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white'

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />

      {!canManageGeneral && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {isVietnamese
            ? 'Chế độ nhân viên: bạn có thể cập nhật hồ sơ, đổi mật khẩu và tùy chỉnh giao diện cá nhân.'
            : 'Staff mode: you can update your profile, change your password, and customize your personal appearance.'}
        </p>
      )}

      {loadError && (
        <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <p>{copy.loadFailure} {loadError}</p>
          <button type="button" className="shrink-0 font-semibold underline" onClick={() => void loadSettings()}>{copy.tryAgain}</button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <nav aria-label={copy.title} className="rounded-2xl border border-slate-200 bg-white p-2 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          {tabs.filter((item) => canManageGeneral || item.id !== 'general').map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  tab === item.id
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400'
                    : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={17} />{item.label[language]}
              </button>
            )
          })}
        </nav>

        <div className="min-h-[360px] rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500" role="status">{copy.loading}</div>
          ) : (
            <>
              {canManageGeneral && tab === 'general' && (
                <section className="max-w-2xl space-y-5">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{copy.generalTitle}</h2>
                    <p className="text-sm text-slate-500">{copy.generalDesc}</p>
                  </div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {copy.airportName}
                    <input required maxLength={100} value={storeName} onChange={(event) => setStoreName(event.target.value)} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {copy.adminEmail}
                    <input required type="email" maxLength={100} value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
                  </label>
                  <Button type="button" onClick={() => void saveGeneral()} loading={isSaving} icon={<Save size={16} />}>{copy.saveChanges}</Button>
                </section>
              )}

              {tab === 'profile' && (
                <section className="max-w-2xl space-y-5">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{copy.profileTitle}</h2>
                    <p className="text-sm text-slate-500">{copy.profileDesc}</p>
                  </div>
                  {profileError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{profileError}</p>}
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-400">
                      {(profileName || 'U').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{profileName}</p>
                      <p className="text-sm text-slate-500">{profileRole}</p>
                    </div>
                  </div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {copy.fullName}
                    <input required maxLength={100} value={profileName} onChange={(event) => setProfileName(event.target.value)} className={inputClass} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {copy.role}
                    <input readOnly value={profileRole} className={`${inputClass} cursor-not-allowed bg-slate-50 dark:bg-slate-800/60`} />
                  </label>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {copy.profileEmail}
                    <input type="email" maxLength={100} value={profileEmail} onChange={(event) => setProfileEmail(event.target.value)} className={inputClass} />
                  </label>
                  <Button type="button" onClick={() => void saveProfile()} loading={isSaving} icon={<Save size={16} />}>{copy.saveProfile}</Button>
                </section>
              )}

              {tab === 'security' && (
                <section className="max-w-2xl space-y-5">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{copy.securityTitle}</h2>
                    <p className="text-sm text-slate-500">{copy.securityDesc}</p>
                  </div>
                  {passwordError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{passwordError}</p>}
                  <form onSubmit={savePassword} className="space-y-4">
                    <PasswordField
                      label={copy.currentPassword}
                      value={currentPassword}
                      onChange={setCurrentPassword}
                      visible={passwordVisibility[0]}
                      onToggleVisibility={() => togglePasswordVisibility(0)}
                      autoComplete="current-password"
                    />
                    <PasswordField
                      label={copy.newPassword}
                      value={newPassword}
                      onChange={setNewPassword}
                      visible={passwordVisibility[1]}
                      onToggleVisibility={() => togglePasswordVisibility(1)}
                      autoComplete="new-password"
                    />
                    <PasswordField
                      label={copy.confirmPassword}
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      visible={passwordVisibility[2]}
                      onToggleVisibility={() => togglePasswordVisibility(2)}
                      autoComplete="new-password"
                    />
                    <p className="text-xs text-slate-500">{isVietnamese ? 'Mật khẩu mới cần có từ 10 đến 72 ký tự.' : 'The new password must be 10–72 characters.'}</p>
                    <Button type="submit" loading={isSaving} icon={<Lock size={16} />}>{copy.updatePassword}</Button>
                  </form>
                </section>
              )}

              {tab === 'notifications' && (
                <section className="max-w-2xl space-y-4">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{copy.notificationTitle}</h2>
                    <p className="text-sm text-slate-500">{copy.notificationDesc}</p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                    <p>{copy.notificationLink}</p>
                  </div>
                </section>
              )}

              {tab === 'appearance' && (
                <section className="max-w-2xl space-y-5">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">{copy.appearanceTitle}</h2>
                    <p className="text-sm text-slate-500">{copy.appearanceDesc}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={theme === 'light'}
                      onClick={() => setTheme('light')}
                      className={`rounded-xl border p-4 text-left ${theme === 'light' ? 'border-brand-500 ring-2 ring-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}
                    >
                      <div className="mb-3 h-20 rounded-lg bg-slate-100" />
                      <p className="font-medium text-slate-900 dark:text-white">{copy.light}</p>
                      <p className="text-xs text-slate-500">{copy.lightDesc}</p>
                    </button>
                    <button
                      type="button"
                      aria-pressed={theme === 'dark'}
                      onClick={() => setTheme('dark')}
                      className={`rounded-xl border p-4 text-left ${theme === 'dark' ? 'border-brand-500 ring-2 ring-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}
                    >
                      <div className="mb-3 h-20 rounded-lg bg-slate-900" />
                      <p className="font-medium text-slate-900 dark:text-white">{copy.dark}</p>
                      <p className="text-xs text-slate-500">{copy.darkDesc}</p>
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
