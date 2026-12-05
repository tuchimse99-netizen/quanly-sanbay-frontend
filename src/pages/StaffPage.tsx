import { AlertCircle, Loader2, Pencil, Plus, Power, RefreshCw, Search, UserRoundCog } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { ImageUploadField } from '../components/common/ImageUploadField'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { ImagePlaceholder } from '../components/common/ImagePlaceholder'
import { api } from '../lib/api'
import { getProfileImage, loadProfileImages, saveProfileImages } from '../lib/profileImages'
import { useAppStore } from '../store/useAppStore'

type StaffStatus = 'Active' | 'Inactive'
type StaffMember = {
  id: number
  ma_nhanvien: string
  ho_ten: string
  chuc_vu: string
  ca_truc: string
  sdt: string | null
  trang_thai: StaffStatus
  taikhoan_id: number | null
  tai_khoan: string | null
  tai_khoan_ten: string | null
  anh_the: string | null
}
type StaffAccount = { id: number; username: string; fullname: string }
type StaffForm = Pick<StaffMember, 'ho_ten' | 'chuc_vu' | 'ca_truc' | 'trang_thai'> & {
  sdt: string
  anh_the: string | null
  taikhoan_id: number | null
  tao_tai_khoan: boolean
  ten_dang_nhap: string
  mat_khau: string
}
type StaffResponse = {
  status: 'success' | 'error'
  data?: { staff: StaffMember[]; accounts: StaffAccount[] }
  message?: string
}
type MutationResponse = { status: 'success' | 'error'; message?: string }
type StatusFilter = 'All' | StaffStatus

const blankForm: StaffForm = {
  ho_ten: '',
  chuc_vu: '',
  ca_truc: '',
  sdt: '',
  anh_the: null,
  trang_thai: 'Active',
  taikhoan_id: null,
  tao_tai_khoan: false,
  ten_dang_nhap: '',
  mat_khau: '',
}
const STAFF_SHIFTS = [
  'Ca sáng (06:00 - 14:00)',
  'Ca chiều (14:00 - 22:00)',
  'Ca đêm (22:00 - 06:00)',
  'Hành chính (08:00 - 17:00)',
] as const
const STAFF_SHIFT_LABELS_EN: Record<typeof STAFF_SHIFTS[number], string> = {
  'Ca sáng (06:00 - 14:00)': 'Morning (06:00 - 14:00)',
  'Ca chiều (14:00 - 22:00)': 'Afternoon (14:00 - 22:00)',
  'Ca đêm (22:00 - 06:00)': 'Night (22:00 - 06:00)',
  'Hành chính (08:00 - 17:00)': 'Administrative (08:00 - 17:00)',
}

function normalizeStaffShift(value: string): string {
  const normalized = value.trim().toLocaleLowerCase('vi')
  if (normalized.includes('sáng') || normalized.includes('sang')) return STAFF_SHIFTS[0]
  if (normalized.includes('chiều') || normalized.includes('chieu')) return STAFF_SHIFTS[1]
  if (normalized.includes('đêm') || normalized.includes('dem')) return STAFF_SHIFTS[2]
  if (normalized.includes('hành chính') || normalized.includes('hanh chinh')) return STAFF_SHIFTS[3]
  return value
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function staffImageKeys(member: Pick<StaffMember, 'id' | 'ho_ten' | 'chuc_vu' | 'ca_truc' | 'sdt'>): string[] {
  return [
    `id:${member.id}`,
    `profile:${JSON.stringify([member.ho_ten.trim(), member.chuc_vu.trim(), member.ca_truc.trim(), member.sdt?.trim() ?? ''])}`,
  ]
}

export function StaffPage() {
  const language = useAppStore((state) => state.language)
  const addToast = useAppStore((state) => state.addToast)
  const isEnglish = language === 'en'
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [accounts, setAccounts] = useState<StaffAccount[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<StaffForm>(blankForm)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [previewImage, setPreviewImage] = useState<{ src: string; name: string } | null>(null)

  const loadStaff = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<StaffResponse>('/staff_api.php')
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.staff) || !Array.isArray(data.data.accounts)) {
        throw new Error(data.message || 'API không trả về danh sách nhân sự hợp lệ.')
      }
      let localImages = new Map<string, string | null>()
      try {
        localImages = await loadProfileImages('staff')
      } catch (error) {
        addToast(`${isEnglish ? 'Unable to read locally saved personnel photos' : 'Không thể đọc ảnh nhân sự đã lưu trên trình duyệt'}: ${errorMessage(error)}`, 'error')
      }
      setStaff(data.data.staff.map((member) => ({
        ...member,
        anh_the: getProfileImage(localImages, staffImageKeys(member), member.anh_the),
      })))
      setAccounts(data.data.accounts)
    } catch (error) {
      setLoadError(`Không tải được danh sách nhân sự: ${errorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadStaff()
  }, [])

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return staff.filter((member) => {
      const matchesSearch = [
        member.ma_nhanvien,
        member.ho_ten,
        member.chuc_vu,
        member.ca_truc,
        member.sdt ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(query))
      return matchesSearch && (statusFilter === 'All' || member.trang_thai === statusFilter)
    })
  }, [search, staff, statusFilter])

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...blankForm })
    setModalOpen(true)
  }

  const openEdit = (member: StaffMember) => {
    setEditingId(member.id)
    setForm({
      ho_ten: member.ho_ten,
      chuc_vu: member.chuc_vu,
      ca_truc: normalizeStaffShift(member.ca_truc),
      sdt: member.sdt ?? '',
      anh_the: member.anh_the,
      trang_thai: member.trang_thai,
      taikhoan_id: member.taikhoan_id,
      tao_tai_khoan: false,
      ten_dang_nhap: '',
      mat_khau: '',
    })
    setModalOpen(true)
  }

  const saveStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    setIsSaving(true)
    try {
      const { data } = await api.post<MutationResponse>('/staff_api.php', {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...form,
        ho_ten: form.ho_ten.trim(),
        chuc_vu: form.chuc_vu.trim(),
        ca_truc: form.ca_truc.trim(),
        sdt: form.sdt.trim() || null,
        anh_the: form.anh_the,
        ...(form.tao_tai_khoan
          ? { ten_dang_nhap: form.ten_dang_nhap.trim(), mat_khau: form.mat_khau, taikhoan_id: null }
          : { ten_dang_nhap: null, mat_khau: null }),
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu hồ sơ nhân sự.')
      try {
        await saveProfileImages('staff', staffImageKeys({
          id: editingId ?? 0,
          ho_ten: form.ho_ten.trim(),
          chuc_vu: form.chuc_vu.trim(),
          ca_truc: form.ca_truc.trim(),
          sdt: form.sdt.trim() || null,
        }), form.anh_the)
      } catch (error) {
        addToast(`${isEnglish ? 'The profile was saved, but its local photo could not be cached' : 'Hồ sơ đã lưu nhưng không thể lưu ảnh dự phòng trên trình duyệt'}: ${errorMessage(error)}`, 'error')
      }
      setModalOpen(false)
      addToast(data.message || (isEnglish ? 'Personnel record saved.' : 'Đã lưu hồ sơ nhân sự.'))
      await loadStaff()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save' : 'Không thể lưu'}: ${errorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleStatus = async (member: StaffMember) => {
    if (busyId !== null) return
    const nextStatus: StaffStatus = member.trang_thai === 'Active' ? 'Inactive' : 'Active'
    const confirmed = window.confirm(isEnglish
      ? `${nextStatus === 'Inactive' ? 'Deactivate' : 'Reactivate'} ${member.ho_ten}?`
      : `Xác nhận ${nextStatus === 'Inactive' ? 'ngừng hoạt động' : 'kích hoạt lại'} nhân sự ${member.ho_ten}?`)
    if (!confirmed) return

    setBusyId(member.id)
    try {
      const { data } = await api.post<MutationResponse>('/staff_api.php', {
        action: 'set_status',
        id: member.id,
        trang_thai: nextStatus,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể cập nhật trạng thái nhân sự.')
      addToast(data.message || (isEnglish ? 'Personnel status updated.' : 'Đã cập nhật trạng thái nhân sự.'))
      await loadStaff()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to update status' : 'Không thể cập nhật trạng thái'}: ${errorMessage(error)}`, 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Employee Accounts' : 'Quản lý tài khoản của nhân viên'}
        description={isEnglish
          ? `${staff.length} personnel records. Linked accounts are disabled when personnel are deactivated.`
          : `${staff.length} hồ sơ nhân sự. Tài khoản liên kết sẽ bị khóa khi nhân sự ngừng hoạt động.`}
        actions={
          <>
            <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadStaff()} loading={isLoading}>
              {isEnglish ? 'Refresh' : 'Tải lại'}
            </Button>
            <Button type="button" icon={<Plus size={17} />} onClick={openCreate}>
              {isEnglish ? 'Add personnel' : 'Thêm nhân sự'}
            </Button>
          </>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isEnglish ? 'Search name, employee code, position, shift, or phone...' : 'Tìm tên, mã nhân viên, chức vụ, ca trực hoặc số điện thoại...'}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            aria-label={isEnglish ? 'Filter personnel status' : 'Lọc trạng thái nhân sự'}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="Active">{isEnglish ? 'Active' : 'Đang hoạt động'}</option>
            <option value="Inactive">{isEnglish ? 'Inactive' : 'Ngừng hoạt động'}</option>
          </select>
        </div>

        {loadError && (
          <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <p>{loadError}</p>
              <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadStaff()}>
                {isEnglish ? 'Try again' : 'Thử lại'}
              </button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />{isEnglish ? 'Loading personnel...' : 'Đang tải nhân sự...'}
          </div>
        ) : loadError ? null : filteredStaff.length === 0 ? (
          <EmptyState
            title={staff.length === 0 ? (isEnglish ? 'No personnel yet' : 'Chưa có hồ sơ nhân sự') : (isEnglish ? 'No matching personnel' : 'Không tìm thấy nhân sự')}
            description={staff.length === 0 ? (isEnglish ? 'Add a personnel record to get started.' : 'Thêm hồ sơ nhân sự để bắt đầu.') : (isEnglish ? 'Try changing your search or filter.' : 'Thử thay đổi từ khóa hoặc bộ lọc.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Photo' : 'Ảnh thẻ'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Employee code' : 'Mã nhân viên'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Full name' : 'Họ và tên'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Position' : 'Chức vụ'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Shift' : 'Ca trực'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Login account' : 'Tài khoản đăng nhập'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Phone' : 'Số điện thoại'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((member) => {
                  const image = member.anh_the
                  return (
                    <tr key={member.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-5 py-3">
                        {image ? (
                          <button
                            type="button"
                            onClick={() => setPreviewImage({ src: image, name: member.ho_ten })}
                            aria-label={`${isEnglish ? 'View photo of' : 'Xem ảnh nhân sự'} ${member.ho_ten}`}
                            className="rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                          >
                            <ImagePlaceholder src={image} label={member.ho_ten} className="h-12 w-10 rounded-lg" />
                          </button>
                        ) : (
                          <ImagePlaceholder label={isEnglish ? 'No photo' : 'Chưa có ảnh'} className="h-12 w-10 rounded-lg" />
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono font-semibold">{member.ma_nhanvien}</td>
                      <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">{member.ho_ten}</td>
                      <td className="px-5 py-4">{member.chuc_vu}</td>
                      <td className="px-5 py-4">{member.ca_truc}</td>
                      <td className="px-5 py-4">
                        {member.tai_khoan
                          ? <><span className="block font-medium">{member.tai_khoan}</span><span className="text-xs text-slate-500">{member.tai_khoan_ten}</span></>
                          : <span className="text-slate-400">{isEnglish ? 'Not linked' : 'Chưa liên kết'}</span>}
                      </td>
                      <td className="px-5 py-4">{member.sdt || '—'}</td>
                      <td className="px-5 py-4">
                        <Badge value={member.trang_thai === 'Active' ? (isEnglish ? 'Active' : 'Đang hoạt động') : (isEnglish ? 'Inactive' : 'Ngừng hoạt động')} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(member)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${member.ho_ten}`} />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            icon={busyId === member.id ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />}
                            disabled={busyId !== null}
                            onClick={() => void toggleStatus(member)}
                            aria-label={`${member.trang_thai === 'Active' ? (isEnglish ? 'Deactivate' : 'Ngừng hoạt động') : (isEnglish ? 'Reactivate' : 'Kích hoạt lại')} ${member.ho_ten}`}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <UserRoundCog size={15} />
        {isEnglish ? 'Deactivating personnel disables the linked login account while preserving the personnel record and history.' : 'Ngừng hoạt động sẽ khóa tài khoản đăng nhập đã liên kết, đồng thời giữ nguyên hồ sơ và lịch sử.'}
      </p>

      <Modal
        open={modalOpen}
        onClose={() => { if (!isSaving) setModalOpen(false) }}
        title={editingId === null ? (isEnglish ? 'Add personnel' : 'Thêm nhân sự') : (isEnglish ? 'Edit personnel' : 'Cập nhật nhân sự')}
        description={isEnglish ? 'Employee code is generated automatically.' : 'Mã nhân viên được hệ thống tạo tự động.'}
      >
        <form onSubmit={saveStaff} className="space-y-4">
          <ImageUploadField
            value={form.anh_the}
            onChange={(anh_the) => setForm((current) => ({ ...current, anh_the }))}
            isEnglish={isEnglish}
            label={isEnglish ? 'Personnel photo' : 'Ảnh nhân sự'}
            disabled={isSaving}
          />
          {editingId === null && (
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
              <input
                type="checkbox"
                checked={form.tao_tai_khoan}
                onChange={(event) => setForm({
                  ...form,
                  tao_tai_khoan: event.target.checked,
                  taikhoan_id: event.target.checked ? null : form.taikhoan_id,
                })}
                className="mt-1"
              />
              <span>
                <span className="block font-medium">{isEnglish ? 'Create a new login account' : 'Tạo tài khoản đăng nhập mới'}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {isEnglish ? 'The account will be saved and linked automatically.' : 'Tài khoản sẽ được lưu vào cơ sở dữ liệu và tự động liên kết với hồ sơ.'}
                </span>
              </span>
            </label>
          )}
          {editingId === null && form.tao_tai_khoan && (
            <>
              <label className="block text-sm font-medium">
                {isEnglish ? 'Username' : 'Tên đăng nhập'}
                <input
                  required
                  maxLength={50}
                  autoComplete="username"
                  value={form.ten_dang_nhap}
                  onChange={(event) => setForm({ ...form, ten_dang_nhap: event.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="block text-sm font-medium">
                {isEnglish ? 'Password' : 'Mật khẩu'}
                <input
                  required
                  type="password"
                  minLength={10}
                  maxLength={72}
                  autoComplete="new-password"
                  value={form.mat_khau}
                  onChange={(event) => setForm({ ...form, mat_khau: event.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  {isEnglish ? 'At least 10 characters.' : 'Mật khẩu cần ít nhất 10 ký tự.'}
                </span>
              </label>
            </>
          )}
          <label className="block text-sm font-medium">
            {isEnglish ? 'Existing login account' : 'Hoặc chọn tài khoản đăng nhập có sẵn'}
            <select
              value={form.taikhoan_id ?? ''}
              disabled={form.tao_tai_khoan}
              onChange={(event) => setForm({ ...form, taikhoan_id: event.target.value ? Number(event.target.value) : null })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">{isEnglish ? 'No account linked' : 'Chưa liên kết tài khoản'}</option>
              {accounts
                .filter((account) => !staff.some((member) => member.taikhoan_id === account.id && member.id !== editingId))
                .map((account) => (
                  <option key={account.id} value={account.id}>{account.username} · {account.fullname}</option>
                ))}
            </select>
            <span className="mt-1 block text-xs text-slate-500">
              {isEnglish ? 'Only existing staff login accounts can be linked; each account can belong to one personnel record.' : 'Chỉ liên kết tài khoản Nhân viên đã có; mỗi tài khoản chỉ gắn với một hồ sơ.'}
            </span>
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Full name' : 'Họ và tên'}
            <input required maxLength={100} value={form.ho_ten} onChange={(event) => setForm({ ...form, ho_ten: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Position' : 'Chức vụ'}
            <input required maxLength={100} value={form.chuc_vu} onChange={(event) => setForm({ ...form, chuc_vu: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Shift' : 'Ca trực'}
            <select required value={form.ca_truc} onChange={(event) => setForm({ ...form, ca_truc: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="">{isEnglish ? 'Select a shift' : 'Chọn ca trực'}</option>
              {form.ca_truc && !STAFF_SHIFTS.some((shift) => shift === form.ca_truc) && (
                <option value={form.ca_truc}>{isEnglish ? `Keep existing shift: ${form.ca_truc}` : `Giữ ca hiện tại: ${form.ca_truc}`}</option>
              )}
              {STAFF_SHIFTS.map((shift) => <option key={shift} value={shift}>{isEnglish ? STAFF_SHIFT_LABELS_EN[shift] : shift}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Phone number' : 'Số điện thoại'}
            <input type="tel" maxLength={20} value={form.sdt} onChange={(event) => setForm({ ...form, sdt: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Status' : 'Trạng thái'}
            <select value={form.trang_thai} onChange={(event) => setForm({ ...form, trang_thai: event.target.value as StaffStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="Active">{isEnglish ? 'Active' : 'Đang hoạt động'}</option>
              <option value="Inactive">{isEnglish ? 'Inactive' : 'Ngừng hoạt động'}</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={isSaving}>{isEnglish ? 'Save' : 'Lưu hồ sơ'}</Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={previewImage !== null}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.name ?? (isEnglish ? 'Personnel photo' : 'Ảnh nhân sự')}
        maxWidth="max-w-3xl"
      >
        {previewImage && <img src={previewImage.src} alt={previewImage.name} className="mx-auto max-h-[70vh] max-w-full rounded-xl object-contain" />}
      </Modal>
    </>
  )
}
