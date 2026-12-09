import axios from 'axios'
import { AlertCircle, Eye, Loader2, LockKeyhole, RefreshCw, Search, ShieldCheck, UnlockKeyhole, UserRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import type { CustomerPassengerProfile } from '../components/common/PublicCustomerAccount'
import { api } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

type CustomerAccountSummary = {
  id: number
  full_name: string
  masked_email: string
  masked_phone: string
  is_active: boolean
  created_at: string
}

type CustomerAccountDetails = {
  id: number
  full_name: string
  email: string
  phone: string
  is_active: boolean
  created_at: string
  profiles: CustomerPassengerProfile[]
  nhat_ky: CustomerAccountAccessLog[]
}

type CustomerAccountAccessLog = {
  id: number
  username: string
  hanh_dong: string
  ngay_tao: string
}

type AccountListResponse = {
  status: 'success' | 'error'
  data?: { accounts: CustomerAccountSummary[]; has_more: boolean }
  message?: string
}

type AccountDetailsResponse = {
  status: 'success' | 'error'
  data?: {
    account: Omit<CustomerAccountDetails, 'profiles' | 'nhat_ky'>
    profiles: CustomerPassengerProfile[]
    nhat_ky: CustomerAccountAccessLog[]
  }
  message?: string
}

type AccountStatusResponse = {
  status: 'success' | 'error'
  data?: { is_active: boolean; changed: boolean }
  message?: string
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function formatCreatedAt(value: string, isEnglish: boolean): string {
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(isEnglish ? 'en-US' : 'vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatAccessAction(action: string, isEnglish: boolean): string {
  const actions: Record<string, { en: string; vi: string }> = {
    view: { en: 'View saved profile', vi: 'Xem chi tiết hồ sơ' },
    status_change: { en: 'Change account status', vi: 'Thay đổi trạng thái tài khoản' },
    status_unchanged: { en: 'Account status unchanged', vi: 'Trạng thái tài khoản không thay đổi' },
    list: { en: 'View account list', vi: 'Xem danh sách' },
  }
  const translatedAction = actions[action]
  return translatedAction ? translatedAction[isEnglish ? 'en' : 'vi'] : action
}

export function CustomerAccountsPage() {
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const [accounts, setAccounts] = useState<CustomerAccountSummary[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedAccount, setSelectedAccount] = useState<CustomerAccountSummary | null>(null)
  const [details, setDetails] = useState<CustomerAccountDetails | null>(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  const loadAccounts = useCallback(async (query: string) => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<AccountListResponse>('/customer_auth_api.php?action=admin_list', {
        params: { search: query.trim() },
      })
      if (data.status !== 'success' || !Array.isArray(data.data?.accounts)) {
        throw new Error(data.message || 'API không trả về danh sách tài khoản khách hợp lệ.')
      }
      setAccounts(data.data.accounts)
      setHasMore(data.data.has_more)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAccounts(search), 250)
    return () => window.clearTimeout(timer)
  }, [loadAccounts, search])

  const openDetails = async (account: CustomerAccountSummary) => {
    setSelectedAccount(account)
    setDetails(null)
    setDetailsError('')
    setIsLoadingDetails(true)
    try {
      const { data } = await api.get<AccountDetailsResponse>(
        `/customer_auth_api.php?action=admin_detail&id=${account.id}`,
      )
      if (
        data.status !== 'success'
        || !data.data?.account
        || !Array.isArray(data.data.profiles)
        || !Array.isArray(data.data.nhat_ky)
      ) {
        throw new Error(data.message || 'Không thể tải chi tiết tài khoản khách.')
      }
      setDetails({
        ...data.data.account,
        profiles: data.data.profiles,
        nhat_ky: data.data.nhat_ky,
      })
    } catch (error) {
      setDetailsError(getErrorMessage(error))
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const closeDetails = () => {
    setSelectedAccount(null)
    setDetails(null)
    setDetailsError('')
  }

  const toggleAccountStatus = async () => {
    if (!details || isUpdatingStatus) return
    const nextIsActive = !details.is_active
    const confirmation = nextIsActive
      ? (isEnglish ? `Reactivate ${details.full_name}'s account?` : `Mở lại tài khoản của ${details.full_name}?`)
      : (isEnglish ? `Disable ${details.full_name}'s account? They will no longer be able to sign in.` : `Khóa tài khoản của ${details.full_name}? Khách sẽ không thể đăng nhập.`)
    if (!window.confirm(confirmation)) return

    setIsUpdatingStatus(true)
    setDetailsError('')
    try {
      const { data } = await api.post<AccountStatusResponse>(
        '/customer_auth_api.php?action=admin_status',
        { id: details.id, is_active: nextIsActive },
      )
      if (data.status !== 'success' || typeof data.data?.is_active !== 'boolean') {
        throw new Error(data.message || 'Không thể cập nhật trạng thái tài khoản.')
      }
      const updatedStatus = data.data.is_active
      setDetails((current) => current ? { ...current, is_active: updatedStatus } : current)
      await loadAccounts(search)
    } catch (error) {
      setDetailsError(getErrorMessage(error))
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const copy = isEnglish
    ? {
      title: 'Customer Accounts',
      description: 'Private account and saved passenger details. Full information is available only to airport administrators.',
      search: 'Search name, email, or phone...',
      refresh: 'Refresh',
      account: 'Account',
      email: 'Email',
      phone: 'Phone',
      status: 'Status',
      created: 'Created',
      action: 'Action',
      recentAccess: 'Recent access log',
      accessTime: 'Time',
      accessActor: 'Performed by',
      accessAction: 'Action',
      noAccessLogs: 'No recent access activity.',
      details: 'Details',
      active: 'Active',
      inactive: 'Disabled',
      noAccounts: 'No customer accounts found',
      loading: 'Loading customer accounts...',
      more: 'Showing the first 100 matches. Refine your search to find other accounts.',
      privacy: 'Full contact and passenger details are fetched only when an administrator opens an account. Access and status changes are logged.',
      savedProfiles: 'Saved passenger profiles',
      noProfiles: 'No saved passenger profiles.',
      nationality: 'Nationality',
      identity: 'ID / passport',
      birthDate: 'Date of birth',
      gender: 'Gender',
      documentType: 'Document type',
      disable: 'Disable account',
      enable: 'Reactivate account',
      close: 'Close',
    }
    : {
      title: 'Tài khoản khách',
      description: 'Quản lý tài khoản và hồ sơ hành khách đã lưu. Chỉ chủ sân bay được xem đầy đủ thông tin.',
      search: 'Tìm theo tên, email hoặc số điện thoại...',
      refresh: 'Tải lại',
      account: 'Tài khoản',
      email: 'Email',
      phone: 'Số điện thoại',
      status: 'Trạng thái',
      created: 'Ngày tạo',
      action: 'Thao tác',
      recentAccess: 'Nhật ký truy cập gần đây',
      accessTime: 'Thời gian',
      accessActor: 'Người thực hiện',
      accessAction: 'Hành động',
      noAccessLogs: 'Chưa có hoạt động truy cập gần đây.',
      details: 'Chi tiết',
      active: 'Đang hoạt động',
      inactive: 'Đã khóa',
      noAccounts: 'Không tìm thấy tài khoản khách',
      loading: 'Đang tải tài khoản khách...',
      more: 'Đang hiển thị tối đa 100 kết quả đầu tiên. Hãy thu hẹp tìm kiếm để tìm tài khoản khác.',
      privacy: 'Thông tin liên hệ và hồ sơ đầy đủ chỉ được tải khi chủ sân bay mở chi tiết tài khoản. Lượt xem và thay đổi trạng thái đều được ghi nhật ký.',
      savedProfiles: 'Hồ sơ hành khách đã lưu',
      noProfiles: 'Khách chưa lưu hồ sơ hành khách nào.',
      nationality: 'Quốc tịch',
      identity: 'CCCD / hộ chiếu',
      birthDate: 'Ngày sinh',
      gender: 'Giới tính',
      documentType: 'Loại giấy tờ',
      disable: 'Khóa tài khoản',
      enable: 'Mở lại tài khoản',
      close: 'Đóng',
    }

  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadAccounts(search)} loading={isLoading}>
            {copy.refresh}
          </Button>
        }
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        <p>{copy.privacy}</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-800">
          <label className="relative flex-1">
            <span className="sr-only">{copy.search}</span>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={copy.search}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        </div>

        {loadError && (
          <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />
            {copy.loading}
          </div>
        ) : loadError ? null : accounts.length === 0 ? (
          <EmptyState title={copy.noAccounts} description={copy.search} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                  <tr>
                    <th className="px-5 py-3">{copy.account}</th>
                    <th className="px-5 py-3">{copy.email}</th>
                    <th className="px-5 py-3">{copy.phone}</th>
                    <th className="px-5 py-3">{copy.status}</th>
                    <th className="px-5 py-3">{copy.created}</th>
                    <th className="px-5 py-3 text-right">{copy.action}</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr key={account.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                          <UserRound size={16} className="text-slate-400" />
                          {account.full_name}
                        </span>
                        <span className="ml-6 text-xs text-slate-500">ID: {account.id}</span>
                      </td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{account.masked_email}</td>
                      <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">{account.masked_phone}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${account.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                          {account.is_active ? copy.active : copy.inactive}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">{formatCreatedAt(account.created_at, isEnglish)}</td>
                      <td className="px-5 py-4 text-right">
                        <Button type="button" variant="secondary" size="sm" icon={<Eye size={15} />} onClick={() => void openDetails(account)}>
                          {copy.details}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasMore && <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800">{copy.more}</p>}
          </>
        )}
      </div>

      <Modal
        open={selectedAccount !== null}
        title={details?.full_name ?? selectedAccount?.full_name ?? copy.details}
        description={isEnglish ? 'Customer account details are restricted to airport administrators.' : 'Thông tin tài khoản khách chỉ dành cho chủ sân bay.'}
        onClose={closeDetails}
        maxWidth="max-w-3xl"
      >
        {detailsError && (
          <div role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
            {detailsError}
          </div>
        )}
        {isLoadingDetails ? (
          <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin" />
            {copy.loading}
          </div>
        ) : details ? (
          <div className="space-y-6">
            <section className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 dark:border-slate-700">
              <div>
                <p className="text-xs text-slate-500">{copy.email}</p>
                <p className="mt-1 break-all font-medium">{details.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{copy.phone}</p>
                <p className="mt-1 font-mono font-medium">{details.phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{copy.status}</p>
                <p className="mt-1 font-medium">{details.is_active ? copy.active : copy.inactive}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{copy.created}</p>
                <p className="mt-1 font-medium">{formatCreatedAt(details.created_at, isEnglish)}</p>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-bold">{copy.savedProfiles} ({details.profiles.length})</h3>
              {details.profiles.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60">{copy.noProfiles}</p>
              ) : (
                <div className="space-y-3">
                  {details.profiles.map((profile) => (
                    <div key={profile.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                      <p className="mb-3 font-semibold">{profile.ho_ten}</p>
                      <dl className="grid gap-3 text-sm sm:grid-cols-2">
                        <div><dt className="text-xs text-slate-500">{copy.identity}</dt><dd className="mt-1 font-mono">{profile.cccd_passport}</dd></div>
                        <div><dt className="text-xs text-slate-500">{copy.birthDate}</dt><dd className="mt-1">{profile.ngay_sinh}</dd></div>
                        <div><dt className="text-xs text-slate-500">{copy.nationality}</dt><dd className="mt-1">{profile.quoc_tich}</dd></div>
                        <div><dt className="text-xs text-slate-500">{copy.gender}</dt><dd className="mt-1">{profile.gioi_tinh}</dd></div>
                        <div><dt className="text-xs text-slate-500">{copy.documentType}</dt><dd className="mt-1">{profile.loai_giay_to}</dd></div>
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="mb-3 text-sm font-bold">{copy.recentAccess}</h3>
              {details.nhat_ky.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60">{copy.noAccessLogs}</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full min-w-[480px] text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60">
                      <tr>
                        <th className="px-3 py-2 font-medium">{copy.accessTime}</th>
                        <th className="px-3 py-2 font-medium">{copy.accessActor}</th>
                        <th className="px-3 py-2 font-medium">{copy.accessAction}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.nhat_ky.map((entry) => (
                        <tr key={entry.id} className="border-t border-slate-100 dark:border-slate-700">
                          <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">{formatCreatedAt(entry.ngay_tao, isEnglish)}</td>
                          <td className="px-3 py-2 font-medium">{entry.username}</td>
                          <td className="px-3 py-2">{formatAccessAction(entry.hanh_dong, isEnglish)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center dark:border-slate-700">
              <Button
                type="button"
                variant="secondary"
                icon={details.is_active ? <LockKeyhole size={15} /> : <UnlockKeyhole size={15} />}
                onClick={() => void toggleAccountStatus()}
                loading={isUpdatingStatus}
              >
                {details.is_active ? copy.disable : copy.enable}
              </Button>
              <Button type="button" onClick={closeDetails}>{copy.close}</Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
