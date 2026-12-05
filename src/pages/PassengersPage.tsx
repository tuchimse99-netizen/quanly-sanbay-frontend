import { AlertCircle, Eye, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, Users } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { api } from '../lib/api'
import { useAppStore } from '../store/useAppStore'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'
import type { Passenger, PassengerStatus } from '../types'

type PassengerForm = {
  ho_ten: string
  cccd_passport: string
  quoc_tich: string
  so_dien_thoai: string
  email: string
  trang_thai: PassengerStatus
}

type PassengerResponse = {
  status: 'success' | 'error'
  data?: Passenger[]
  message?: string
}

type MutationResponse = { status: 'success' | 'error'; message?: string }
type StatusFilter = 'All' | PassengerStatus

const blankPassenger: PassengerForm = {
  ho_ten: '',
  cccd_passport: '',
  quoc_tich: '',
  so_dien_thoai: '',
  email: '',
  trang_thai: 'Active',
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function maskedIdentity(value: string): string {
  return value.length <= 4 ? value : `•••••••${value.slice(-4)}`
}

function passengerStatusText(status: PassengerStatus, isEnglish: boolean): string {
  return status === 'Active' ? (isEnglish ? 'Active' : 'Đang hoạt động') : (isEnglish ? 'Inactive' : 'Ngừng hoạt động')
}

export function PassengersPage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const { user } = useAuth()
  const canManage = hasRequiredRole(user?.role, 'Administrator')
  const isEnglish = language === 'en'
  const [passengers, setPassengers] = useState<Passenger[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PassengerForm>(blankPassenger)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedPassenger, setSelectedPassenger] = useState<Passenger | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const loadPassengers = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<PassengerResponse>('/passenger_api.php')
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'API không trả về danh sách hành khách hợp lệ.')
      }
      setPassengers(data.data)
    } catch (error) {
      setLoadError(`Không tải được danh sách hành khách: ${getErrorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadPassengers()
  }, [])

  const filteredPassengers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return passengers.filter((passenger) => {
      const matchesSearch = [
        passenger.ma_hk,
        passenger.ho_ten,
        passenger.cccd_passport,
        passenger.quoc_tich ?? '',
        passenger.so_dien_thoai ?? '',
        passenger.email ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(query))
      return matchesSearch && (statusFilter === 'All' || passenger.trang_thai === statusFilter)
    })
  }, [passengers, search, statusFilter])

  const openCreate = () => {
    setEditing({ ...blankPassenger })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEdit = (passenger: Passenger) => {
    setEditing({
      ho_ten: passenger.ho_ten,
      cccd_passport: passenger.cccd_passport,
      quoc_tich: passenger.quoc_tich ?? '',
      so_dien_thoai: passenger.so_dien_thoai ?? '',
      email: passenger.email ?? '',
      trang_thai: passenger.trang_thai,
    })
    setEditingId(passenger.id)
    setSelectedPassenger(null)
    setModalOpen(true)
  }

  const savePassenger = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    setIsSaving(true)
    try {
      const payload = {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...editing,
        ho_ten: editing.ho_ten.trim(),
        cccd_passport: editing.cccd_passport.trim(),
        quoc_tich: editing.quoc_tich.trim(),
        so_dien_thoai: editing.so_dien_thoai.trim() || null,
        email: editing.email.trim() || null,
      }
      const { data } = await api.post<MutationResponse>('/passenger_api.php', payload)
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu hành khách.')
      setModalOpen(false)
      addToast(data.message || (editingId === null ? (isEnglish ? 'Passenger added.' : 'Đã thêm hành khách.') : (isEnglish ? 'Passenger updated.' : 'Đã cập nhật hành khách.')))
      await loadPassengers()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save' : 'Không thể lưu'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const deletePassenger = async (passenger: Passenger) => {
    if (passenger.ticket_count > 0) {
      addToast(isEnglish ? 'A passenger with tickets or flight history cannot be deleted.' : 'Không thể xóa hành khách đang có vé hoặc lịch sử chuyến bay', 'error')
      return
    }
    if (deletingId !== null || !window.confirm(isEnglish ? `Are you sure you want to delete passenger record ${passenger.ho_ten}?` : `Bạn có chắc muốn xóa hồ sơ hành khách ${passenger.ho_ten}?`)) return
    setDeletingId(passenger.id)
    try {
      const { data } = await api.post<MutationResponse>('/passenger_api.php', { action: 'delete', id: passenger.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xóa hành khách.')
      setSelectedPassenger(null)
      addToast(data.message || (isEnglish ? 'Passenger deleted.' : 'Đã xóa hành khách.'))
      await loadPassengers()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete' : 'Không thể xóa'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      {!canManage && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {isEnglish
            ? 'Staff mode: basic lookup only. Passenger record changes and document details are managed by the airport owner.'
            : 'Chế độ nhân viên: chỉ tra cứu thông tin cơ bản. Thay đổi dữ liệu và xem chi tiết giấy tờ do chủ sân bay quản lý.'}
        </p>
      )}
      <PageHeader
        title={isEnglish ? 'Passengers' : 'Hành khách'}
        description={isEnglish ? `${passengers.length} passenger records.` : `Có ${passengers.length} hồ sơ hành khách.`}
        actions={canManage ? (
          <Button icon={<Plus size={17} />} onClick={openCreate}>
            {isEnglish ? 'Add passenger' : 'Thêm hành khách'}
          </Button>
        ) : undefined}
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={canManage
                ? (isEnglish ? 'Search name, code, ID/passport, or contact...' : 'Tìm tên, mã, CCCD/hộ chiếu, liên hệ...')
                : (isEnglish ? 'Search passenger name, code, or nationality...' : 'Tìm tên, mã hành khách hoặc quốc tịch...')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter by status' : 'Lọc theo trạng thái'}
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="Active">{isEnglish ? 'Active' : 'Đang hoạt động'}</option>
            <option value="Inactive">{isEnglish ? 'Inactive' : 'Ngừng hoạt động'}</option>
          </select>
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadPassengers()} loading={isLoading}>
            {isEnglish ? 'Refresh' : 'Tải lại'}
          </Button>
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
            {isEnglish ? 'Loading passengers...' : 'Đang tải hành khách...'}
          </div>
        ) : loadError ? null : filteredPassengers.length === 0 ? (
          <EmptyState
            title={passengers.length === 0 ? (isEnglish ? 'No passengers yet' : 'Chưa có hành khách') : (isEnglish ? 'No passengers found' : 'Không tìm thấy hành khách')}
            description={passengers.length === 0 ? (isEnglish ? 'Add a passenger record to get started.' : 'Thêm hồ sơ hành khách để bắt đầu quản lý.') : (isEnglish ? 'Try changing your search or filters.' : 'Thử thay đổi từ khóa hoặc bộ lọc.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Passenger' : 'Hành khách'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'ID / Passport' : 'CCCD / Hộ chiếu'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Nationality' : 'Quốc tịch'}</th>
                  {canManage && <th className="px-5 py-3">{isEnglish ? 'Contact' : 'Liên hệ'}</th>}
                  <th className="px-5 py-3">{isEnglish ? 'Tickets' : 'Vé'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  {canManage && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredPassengers.map((passenger) => (
                  <tr key={passenger.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4">
                      {canManage ? <button type="button" onClick={() => setSelectedPassenger(passenger)} className="text-left">
                        <span>
                          <span className="block font-semibold text-slate-900 dark:text-white">{passenger.ho_ten}</span>
                          <span className="block text-xs text-slate-500">{passenger.ma_hk}</span>
                        </span>
                      </button> : (
                        <span>
                          <span className="block font-semibold text-slate-900 dark:text-white">{passenger.ho_ten}</span>
                          <span className="block text-xs text-slate-500">{passenger.ma_hk}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">{maskedIdentity(passenger.cccd_passport)}</td>
                    <td className="px-5 py-4">{passenger.quoc_tich || (isEnglish ? 'Not updated' : 'Chưa cập nhật')}</td>
                    {canManage && <td className="px-5 py-4">
                      <span className="block">{passenger.so_dien_thoai || '—'}</span>
                      <span className="text-xs text-slate-500">{passenger.email || '—'}</span>
                    </td>}
                    <td className="px-5 py-4">{passenger.ticket_count}</td>
                    <td className="px-5 py-4"><Badge value={passengerStatusText(passenger.trang_thai, isEnglish)} /></td>
                    {canManage && <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="sm" icon={<Eye size={16} />} onClick={() => setSelectedPassenger(passenger)} aria-label={`${isEnglish ? 'View' : 'Xem'} ${passenger.ho_ten}`} />
                        <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(passenger)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${passenger.ho_ten}`} />
                        <Button type="button" variant="ghost" size="sm" icon={deletingId === passenger.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={deletingId !== null} onClick={() => void deletePassenger(passenger)} aria-label={`${isEnglish ? 'Delete' : 'Xóa'} ${passenger.ho_ten}`} />
                      </div>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Users size={15} />
        {isEnglish ? 'Passenger codes are generated automatically. ID/passport numbers are partially masked; records with ticket or flight history cannot be deleted.' : 'Mã hành khách được tạo tự động. CCCD/hộ chiếu được che mờ; hồ sơ có vé hoặc lịch sử chuyến bay không thể bị xóa.'}
      </p>

      <Modal
        open={modalOpen}
        onClose={() => { if (!isSaving) setModalOpen(false) }}
        title={editingId === null ? (isEnglish ? 'Add passenger' : 'Thêm hành khách') : (isEnglish ? 'Update passenger' : 'Cập nhật hành khách')}
        description={isEnglish ? 'Details are saved in MySQL and linked to tickets using the passenger code.' : 'Thông tin được lưu trong MySQL và dùng mã hành khách để liên kết vé.'}
      >
        <form onSubmit={savePassenger} className="space-y-4">
          <label className="block text-sm font-medium">
            {isEnglish ? 'Full name' : 'Họ và tên'}
            <input required maxLength={100} value={editing.ho_ten} onChange={(event) => setEditing({ ...editing, ho_ten: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'ID / Passport' : 'CCCD / Hộ chiếu'}
              <input required maxLength={30} value={editing.cccd_passport} onChange={(event) => setEditing({ ...editing, cccd_passport: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Nationality' : 'Quốc tịch'}
              <input required maxLength={80} value={editing.quoc_tich} onChange={(event) => setEditing({ ...editing, quoc_tich: event.target.value })} placeholder={isEnglish ? 'e.g. Vietnamese' : 'VD: Việt Nam'} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Phone number' : 'Số điện thoại'}
              <input type="tel" maxLength={20} value={editing.so_dien_thoai} onChange={(event) => setEditing({ ...editing, so_dien_thoai: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              Email
              <input type="email" maxLength={100} value={editing.email} onChange={(event) => setEditing({ ...editing, email: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Status' : 'Trạng thái'}
            <select value={editing.trang_thai} onChange={(event) => setEditing({ ...editing, trang_thai: event.target.value as PassengerStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="Active">{isEnglish ? 'Active' : 'Đang hoạt động'}</option>
              <option value="Inactive">{isEnglish ? 'Inactive' : 'Ngừng hoạt động'}</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={isSaving}>{editingId === null ? (isEnglish ? 'Add passenger' : 'Thêm hành khách') : (isEnglish ? 'Save changes' : 'Lưu thay đổi')}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={canManage && selectedPassenger !== null}
        onClose={() => setSelectedPassenger(null)}
        title={selectedPassenger?.ho_ten ?? (isEnglish ? 'Passenger details' : 'Thông tin hành khách')}
        description={selectedPassenger ? `${isEnglish ? 'Passenger code' : 'Mã hành khách'} ${selectedPassenger.ma_hk}` : undefined}
      >
        {selectedPassenger && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="text-xs text-slate-500">{isEnglish ? 'ID / Passport' : 'CCCD / Hộ chiếu'}</p><p className="mt-1 font-mono font-medium">{selectedPassenger.cccd_passport}</p></div>
              <div><p className="text-xs text-slate-500">{isEnglish ? 'Nationality' : 'Quốc tịch'}</p><p className="mt-1 font-medium">{selectedPassenger.quoc_tich || (isEnglish ? 'Not updated' : 'Chưa cập nhật')}</p></div>
              <div><p className="text-xs text-slate-500">{isEnglish ? 'Phone number' : 'Số điện thoại'}</p><p className="mt-1 font-medium">{selectedPassenger.so_dien_thoai || (isEnglish ? 'Not updated' : 'Chưa cập nhật')}</p></div>
              <div><p className="text-xs text-slate-500">Email</p><p className="mt-1 font-medium">{selectedPassenger.email || (isEnglish ? 'Not updated' : 'Chưa cập nhật')}</p></div>
              <div><p className="text-xs text-slate-500">{isEnglish ? 'Linked tickets' : 'Số vé liên kết'}</p><p className="mt-1 font-medium">{selectedPassenger.ticket_count}</p></div>
              <div><p className="text-xs text-slate-500">{isEnglish ? 'Status' : 'Trạng thái'}</p><div className="mt-1"><Badge value={passengerStatusText(selectedPassenger.trang_thai, isEnglish)} /></div></div>
            </div>
            {selectedPassenger.ticket_count > 0 && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{isEnglish ? 'A passenger with tickets or flight history cannot be deleted.' : 'Không thể xóa hành khách đang có vé hoặc lịch sử chuyến bay'}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button type="button" variant="secondary" onClick={() => setSelectedPassenger(null)}>{isEnglish ? 'Close' : 'Đóng'}</Button>
              <Button type="button" icon={<Pencil size={16} />} onClick={() => openEdit(selectedPassenger)}>{isEnglish ? 'Edit record' : 'Sửa hồ sơ'}</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
