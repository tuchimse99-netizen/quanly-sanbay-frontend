import { useState, useEffect } from 'react'
import { Bell, Lock, Palette, Save, User, Settings as SettingsIcon } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { useAppStore } from '../store/useAppStore'

const tabs = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
]

export function SettingsPage() {
  const { theme, setTheme, addToast } = useAppStore()
  const [tab, setTab] = useState('general')
  
  // State cho General settings
  const [storeName, setStoreName] = useState('')
  const [email, setEmail] = useState('')

  // State cho Profile (kết nối database)
  const [profileName, setProfileName] = useState('')
  const [profileRole, setProfileRole] = useState('')
  const [profileEmail, setProfileEmail] = useState('')

  // State phụ cho các tab khác
  const [twoFactor, setTwoFactor] = useState(true)
  const [emailNotifications, setEmailNotifications] = useState(true)

  // Tải dữ liệu an toàn khi mở trang hoặc F5
  useEffect(() => {
    // 1. Tải General settings
    fetch('http://localhost/quanly-log/php/get-settings.php', { credentials: 'include' })
      .then(async (res) => {
        const text = await res.text()
        try { return JSON.parse(text) } catch { return { status: 'error' } }
      })
      .then((data) => {
        if (data && data.status === 'success' && data.data) {
          if (data.data.store_name) {
            setStoreName(data.data.store_name)
            // Đồng bộ luôn vào localStorage khi tải xong từ DB
            localStorage.setItem('store_name', data.data.store_name)
            window.dispatchEvent(new Event('store_name_updated'))
          }
          if (data.data.admin_email) setEmail(data.data.admin_email)
        }
      })
      .catch((err) => console.log('Lỗi tải cài đặt chung:', err))

    // 2. Tải Profile của user đang đăng nhập
    fetch('http://localhost/quanly-log/php/get-profile.php', { credentials: 'include' })
      .then(async (res) => {
        const text = await res.text()
        try { return JSON.parse(text) } catch { return { status: 'error' } }
      })
      .then((data) => {
        if (data && data.status === 'success' && data.data) {
          setProfileName(data.data.full_name || '')
          setProfileRole(data.data.role || '')
          setProfileEmail(data.data.email || '')
        }
      })
      .catch((err) => console.log('Lỗi tải profile:', err))
  }, [])

  // Lưu General settings
  const saveGeneral = async () => {
    try {
      const response = await fetch('http://localhost/quanly-log/php/update-settings.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ store_name: storeName, admin_email: email }),
      })
      const result = await response.json()
      if (result.status === 'success') {
        // 1. Lưu vào localStorage
        localStorage.setItem('store_name', storeName)
        // 2. Phát sự kiện để Sidebar tự cập nhật theo ngay lập tức
        window.dispatchEvent(new Event('store_name_updated'))

        addToast('General settings saved successfully.')
      } else {
        addToast('Error: ' + result.message)
      }
    } catch {
      addToast('Không thể kết nối đến server PHP.')
    }
  }

  // Lưu Profile vào database
  const saveProfile = async () => {
    try {
      const response = await fetch('http://localhost/quanly-log/php/update-profile.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          full_name: profileName,
          role: profileRole,
          email: profileEmail,
        }),
      })
      const result = await response.json()
      if (result.status === 'success') {
        addToast('Profile saved to database successfully!')
      } else {
        addToast('Error: ' + result.message)
      }
    } catch {
      addToast('Không thể kết nối đến server PHP.')
    }
  }

  const saveSecurity = () => addToast('Security settings saved successfully.')
  const saveNotifications = () => addToast('Notification preferences saved.')

  return (
    <>
      <PageHeader title="Settings" description="Manage your store, account and interface preferences." />
      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        {/* Menu danh sách các tab cài đặt */}
        <nav className="rounded-2xl border border-slate-200 bg-white p-2 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((item) => { 
            const Icon = item.icon; 
            return (
              <button 
                key={item.id} 
                onClick={() => setTab(item.id)} 
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${tab === item.id ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                <Icon size={17} />{item.label}
              </button>
            ) 
          })}
        </nav>

        {/* Khu vực hiển thị nội dung từng tab */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          {/* Tab General */}
          {tab === 'general' && (
            <section className="space-y-5">
              <div><h2 className="font-semibold">General settings</h2><p className="text-sm text-slate-500">Basic store configuration.</p></div>
              <label className="block text-sm font-medium">Store name<input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
              <label className="block text-sm font-medium">Admin email<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
              <Button onClick={saveGeneral} icon={<Save size={16} />}>Save changes</Button>
            </section>
          )}
          
          {/* Tab Profile */}
          {tab === 'profile' && (
            <section className="space-y-5">
              <div><h2 className="font-semibold">Profile</h2><p className="text-sm text-slate-500">Your account profile.</p></div>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-400">
                  {(profileName || 'U').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold">{profileName}</p>
                  <p className="text-sm text-slate-500">{profileRole}</p>
                </div>
              </div>
              <label className="block text-sm font-medium">Full Name<input value={profileName} onChange={(e) => setProfileName(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
              <label className="block text-sm font-medium">Role / Title<input value={profileRole} onChange={(e) => setProfileRole(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
              <label className="block text-sm font-medium">Profile Email<input value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} type="email" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
              <Button onClick={saveProfile} icon={<Save size={16} />}>Save profile</Button>
            </section>
          )}

          {/* Tab Security */}
          {tab === 'security' && (
            <section className="space-y-5">
              <div><h2 className="font-semibold">Security</h2><p className="text-sm text-slate-500">Protect access.</p></div>
              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div><p className="text-sm font-medium">Two-factor authentication</p><p className="text-xs text-slate-500">Require a second factor when signing in.</p></div><input type="checkbox" checked={twoFactor} onChange={(e) => setTwoFactor(e.target.checked)} className="h-4 w-4 accent-brand-600" /></label>
              <Button onClick={saveSecurity}>Save security</Button>
            </section>
          )}
          
          {/* Tab Notifications */}
          {tab === 'notifications' && (
            <section className="space-y-5">
              <div><h2 className="font-semibold">Notifications</h2><p className="text-sm text-slate-500">Choose which events reach your inbox.</p></div>
              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div><p className="text-sm font-medium">Email notifications</p><p className="text-xs text-slate-500">Orders, customer messages and alerts.</p></div><input type="checkbox" checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} className="h-4 w-4 accent-brand-600" /></label>
              <Button onClick={saveNotifications}>Save notifications</Button>
            </section>
          )}

          {/* Tab Appearance */}
          {tab === 'appearance' && (
            <section className="space-y-5">
              <div><h2 className="font-semibold">Appearance</h2><p className="text-sm text-slate-500">Customize how UI looks.</p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <button onClick={() => setTheme('light')} className={`rounded-xl border p-4 text-left ${theme === 'light' ? 'border-brand-500 ring-2 ring-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}><div className="mb-3 h-20 rounded-lg bg-slate-100" /><p className="font-medium">Light</p><p className="text-xs text-slate-500">Clean and bright interface.</p></button>
                <button onClick={() => setTheme('dark')} className={`rounded-xl border p-4 text-left ${theme === 'dark' ? 'border-brand-500 ring-2 ring-brand-500/10' : 'border-slate-200 dark:border-slate-700'}`}><div className="mb-3 h-20 rounded-lg bg-slate-900" /><p className="font-medium">Dark</p><p className="text-xs text-slate-500">Low-light friendly interface.</p></button>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  )
}