import { AlertCircle, Loader2, Pencil, Plane, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { ImagePlaceholder } from '../components/common/ImagePlaceholder'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { api } from '../lib/api'
import { airlineLogoSource, findAirlineByName } from '../lib/airlineBranding'
import { getProfileImage, loadProfileImages } from '../lib/profileImages'
import { useAppStore } from '../store/useAppStore'
import type { Airline, Aircraft, AircraftOperationalStatus, AircraftStatus } from '../types'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'

type AircraftForm = Omit<Aircraft, 'id' | 'flight_count' | 'trang_thai' | 'trang_thai_ghi_nhan'> & {
  trang_thai: AircraftOperationalStatus
}
type AircraftResponse = {
  status: 'success' | 'error'
  data?: { aircraft: Aircraft[] }
  message?: string
}
type AirlineResponse = { status: 'success' | 'error'; data?: Airline[]; message?: string }
type MutationResponse = { status: 'success' | 'error'; message?: string }
type StatusFilter = 'All' | AircraftStatus

const statuses: AircraftOperationalStatus[] = ['San sang', 'Bao tri', 'Ngung khai thac', 'Da thanh ly']
const filterStatuses: AircraftStatus[] = [...statuses, 'Dang bay']
const blankAircraft: AircraftForm = {
  ma_dang_ky: '',
  so_serial: '',
  hang_san_xuat: '',
  dong_may_bay: '',
  hang_hang_khong: '',
  so_ghe: 0,
  nam_san_xuat: null,
  trang_thai: 'San sang',
  ghi_chu: '',
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function statusLabel(status: AircraftStatus, isEnglish: boolean): string {
  const labels: Record<AircraftStatus, { vi: string; en: string }> = {
    'San sang': { vi: 'Sẵn sàng', en: 'Available' },
    'Dang bay': { vi: 'Đang bay', en: 'In flight' },
    'Bao tri': { vi: 'Đang bảo dưỡng', en: 'Under maintenance' },
    'Ngung khai thac': { vi: 'Ngừng hoạt động', en: 'Grounded' },
    'Da thanh ly': { vi: 'Đã thanh lý', en: 'Retired' },
  }
  return labels[status][isEnglish ? 'en' : 'vi']
}

export function AircraftPage() {
  const language = useAppStore((state) => state.language)
  const addToast = useAppStore((state) => state.addToast)
  const isEnglish = language === 'en'
  const { user } = useAuth()
  const canManage = hasRequiredRole(user?.role, 'Administrator')
  const [aircraft, setAircraft] = useState<Aircraft[]>([])
  const [airlines, setAirlines] = useState<Airline[]>([])
  const [airlineLoadError, setAirlineLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<AircraftForm>({ ...blankAircraft })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const loadAircraft = async (showLoading = true) => {
    if (showLoading) setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<AircraftResponse>('/aircraft_api.php')
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.aircraft)) {
        throw new Error(data.message || 'API không trả về danh sách máy bay hợp lệ.')
      }
      setAircraft(data.data.aircraft)
    } catch (error) {
      setLoadError(`${isEnglish ? 'Unable to load aircraft data' : 'Không tải được dữ liệu máy bay'}: ${errorMessage(error)}`)
    } finally {
      if (showLoading) setIsLoading(false)
    }
  }

  const loadAirlines = async () => {
    setAirlineLoadError('')
    try {
      const { data } = await api.get<AirlineResponse>('/airline_api.php')
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'API không trả về danh sách hãng hợp lệ.')
      }
      let localImages = new Map<string, string | null>()
      try {
        localImages = await loadProfileImages('airline')
      } catch (error) {
        addToast(`${isEnglish ? 'Unable to read locally saved airline logos' : 'Không thể đọc logo hãng đã lưu trên trình duyệt'}: ${errorMessage(error)}`, 'error')
      }
      setAirlines(data.data.map((airline) => ({
        ...airline,
        logo: getProfileImage(localImages, [`id:${airline.id}`, `code:${airline.ma_hang.trim().toUpperCase()}`], airline.logo),
      })))
    } catch (error) {
      setAirlineLoadError(`${isEnglish ? 'Unable to load airlines' : 'Không tải được danh sách hãng hàng không'}: ${errorMessage(error)}`)
    }
  }

  useEffect(() => {
    void loadAircraft()
    void loadAirlines()
    const refreshTimer = window.setInterval(() => void loadAircraft(false), 60_000)
    return () => window.clearInterval(refreshTimer)
  }, [])

  const filteredAircraft = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return aircraft.filter((item) => {
      const matchesQuery = `${item.ma_dang_ky} ${item.so_serial ?? ''} ${item.hang_san_xuat} ${item.dong_may_bay} ${item.hang_hang_khong}`.toLocaleLowerCase().includes(query)
      return matchesQuery && (statusFilter === 'All' || item.trang_thai === statusFilter)
    })
  }, [aircraft, search, statusFilter])

  const openCreate = () => {
    setForm({ ...blankAircraft })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEdit = (item: Aircraft) => {
    const { id: _id, flight_count: _flightCount, trang_thai, trang_thai_ghi_nhan, ...aircraftForm } = item
    setForm({
      ...aircraftForm,
      trang_thai: trang_thai_ghi_nhan ?? (trang_thai === 'Dang bay' ? 'San sang' : trang_thai),
    })
    setEditingId(item.id)
    setModalOpen(true)
  }

  const saveAircraft = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    setIsSaving(true)
    try {
      const { data } = await api.post<MutationResponse>('/aircraft_api.php', {
        action: editingId === null ? 'create_aircraft' : 'update_aircraft',
        ...(editingId === null ? {} : { id: editingId }),
        ...form,
        ma_dang_ky: form.ma_dang_ky.trim().toUpperCase(),
        so_serial: form.so_serial?.trim() || null,
        hang_san_xuat: form.hang_san_xuat.trim(),
        dong_may_bay: form.dong_may_bay.trim(),
        hang_hang_khong: form.hang_hang_khong.trim(),
        so_ghe: Number(form.so_ghe),
        nam_san_xuat: form.nam_san_xuat ? Number(form.nam_san_xuat) : null,
        ghi_chu: form.ghi_chu?.trim() || null,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu thông tin máy bay.')
      setModalOpen(false)
      addToast(data.message || (isEnglish ? 'Aircraft saved.' : 'Đã lưu thông tin máy bay.'))
      await loadAircraft()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save aircraft' : 'Không thể lưu máy bay'}: ${errorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const deleteAircraft = async (item: Aircraft) => {
    if (busyId !== null) return
    const confirmMessage = isEnglish
      ? `Delete aircraft ${item.ma_dang_ky}? Aircraft used by a flight cannot be deleted.`
      : `Xóa máy bay ${item.ma_dang_ky}? Không thể xóa máy bay đang được chuyến bay sử dụng.`
    if (!window.confirm(confirmMessage)) return

    setBusyId(item.id)
    try {
      const { data } = await api.post<MutationResponse>('/aircraft_api.php', { action: 'delete_aircraft', id: item.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xóa máy bay.')
      addToast(data.message || (isEnglish ? 'Aircraft deleted.' : 'Đã xóa máy bay.'))
      await loadAircraft()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete aircraft' : 'Không thể xóa máy bay'}: ${errorMessage(error)}`, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const updateForm = <K extends keyof AircraftForm>(key: K, value: AircraftForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Aircraft' : 'Máy bay'}
        description={isEnglish
          ? `Register aircraft and assign them to scheduled flights. ${aircraft.length} aircraft in the system.`
          : `Quản lý thông tin máy bay và phân công cho lịch bay. Hiện có ${aircraft.length} máy bay.`}
        actions={
          <div className="flex gap-2">
            {canManage && <Button icon={<Plus size={17} />} onClick={openCreate}>{isEnglish ? 'Add aircraft' : 'Thêm máy bay'}</Button>}
            <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadAircraft()} loading={isLoading}>
              {isEnglish ? 'Refresh' : 'Tải lại'}
            </Button>
          </div>
        }
      />

      {!canManage && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {isEnglish ? 'Staff mode: aircraft records are view-only.' : 'Chế độ nhân viên: chỉ xem thông tin máy bay.'}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isEnglish ? 'Search registration, model, or airline...' : 'Tìm mã đăng ký, dòng máy bay hoặc hãng hàng không...'}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter aircraft status' : 'Lọc trạng thái máy bay'}
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            {filterStatuses.map((status) => <option key={status} value={status}>{statusLabel(status, isEnglish)}</option>)}
          </select>
        </div>

        {loadError && (
          <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />{isEnglish ? 'Loading aircraft...' : 'Đang tải danh sách máy bay...'}
          </div>
        ) : loadError ? null : filteredAircraft.length === 0 ? (
          <EmptyState
            title={aircraft.length === 0 ? (isEnglish ? 'No aircraft registered' : 'Chưa có máy bay') : (isEnglish ? 'No aircraft found' : 'Không tìm thấy máy bay')}
            description={aircraft.length === 0
              ? (isEnglish ? 'Add an aircraft to make it available for flight assignment.' : 'Thêm máy bay để có thể phân công cho chuyến bay.')
              : (isEnglish ? 'Try another search or status filter.' : 'Thử từ khóa hoặc trạng thái khác.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Registration' : 'Mã đăng ký'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Aircraft' : 'Máy bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Airline' : 'Hãng hàng không'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Seats' : 'Số ghế'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Flights' : 'Số chuyến bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  {canManage && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredAircraft.map((item) => {
                  const airline = findAirlineByName(airlines, item.hang_hang_khong)
                  return (
                  <tr key={item.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4">
                      <span className="block font-mono font-semibold text-slate-900 dark:text-white">{item.ma_dang_ky}</span>
                      {item.so_serial && <span className="text-xs text-slate-500">S/N {item.so_serial}</span>}
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-medium">{item.hang_san_xuat} {item.dong_may_bay}</span>
                      {item.nam_san_xuat && <span className="text-xs text-slate-500">{item.nam_san_xuat}</span>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <ImagePlaceholder
                          src={airline ? airlineLogoSource(airline) : null}
                          label={item.hang_hang_khong}
                          className="h-8 w-20 rounded-md border-slate-200 bg-white dark:bg-white"
                        />
                        <span>{item.hang_hang_khong}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">{item.so_ghe}</td>
                    <td className="px-5 py-4">{item.flight_count}</td>
                    <td className="px-5 py-4"><Badge value={statusLabel(item.trang_thai, isEnglish)} /></td>
                    {canManage && (
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(item)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${item.ma_dang_ky}`} />
                          <Button type="button" variant="ghost" size="sm" icon={busyId === item.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={busyId !== null} onClick={() => void deleteAircraft(item)} aria-label={`${isEnglish ? 'Delete' : 'Xóa'} ${item.ma_dang_ky}`} />
                        </div>
                      </td>
                    )}
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Plane size={15} />
        {isEnglish
          ? 'Aircraft currently assigned to a flight cannot be deleted. Flight progress is estimated from scheduled times and is not live tracking.'
          : 'Không thể xóa máy bay đang được chuyến bay sử dụng. Trạng thái đang bay được ước tính theo lịch, không phải định vị trực tiếp.'}
      </p>

      <Modal
        open={modalOpen}
        onClose={() => { if (!isSaving) setModalOpen(false) }}
        title={editingId === null ? (isEnglish ? 'Register aircraft' : 'Đăng ký máy bay') : (isEnglish ? 'Update aircraft' : 'Cập nhật máy bay')}
        description={isEnglish ? 'Enter aircraft registration, airline, and seating details.' : 'Nhập mã đăng ký, hãng hàng không và thông tin chỗ ngồi.'}
      >
        <form onSubmit={saveAircraft} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Registration' : 'Mã đăng ký'}
              <input required maxLength={20} value={form.ma_dang_ky} onChange={(event) => updateForm('ma_dang_ky', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 uppercase dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Serial number (optional)' : 'Số serial (không bắt buộc)'}
              <input maxLength={40} value={form.so_serial ?? ''} onChange={(event) => updateForm('so_serial', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Manufacturer' : 'Nhà sản xuất'}
              <input required maxLength={80} value={form.hang_san_xuat} onChange={(event) => updateForm('hang_san_xuat', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Model' : 'Dòng máy bay'}
              <input required maxLength={80} value={form.dong_may_bay} onChange={(event) => updateForm('dong_may_bay', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Airline' : 'Hãng hàng không'}
              <select
                required
                value={form.hang_hang_khong}
                onChange={(event) => updateForm('hang_hang_khong', event.target.value)}
                disabled={airlines.length === 0}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">{isEnglish ? 'Select an airline' : 'Chọn hãng hàng không'}</option>
                {form.hang_hang_khong && !airlines.some((airline) => airline.ten_hang === form.hang_hang_khong) && (
                  <option value={form.hang_hang_khong}>{form.hang_hang_khong} ({isEnglish ? 'legacy record' : 'dữ liệu cũ'})</option>
                )}
                {airlines.map((airline) => <option key={airline.id} value={airline.ten_hang}>{airline.ten_hang}</option>)}
              </select>
              {airlineLoadError && <span role="alert" className="mt-1 block text-xs text-rose-600">{airlineLoadError}</span>}
              {!airlineLoadError && airlines.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'Add airlines before registering aircraft.' : 'Hãy thêm hãng hàng không trước khi đăng ký máy bay.'}</span>}
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Seat capacity' : 'Sức chứa ghế'}
              <input required type="number" min="1" max="65535" value={form.so_ghe} onChange={(event) => updateForm('so_ghe', Number(event.target.value))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Manufacturing year (optional)' : 'Năm sản xuất (không bắt buộc)'}
              <input type="number" min="1901" max="2155" value={form.nam_san_xuat ?? ''} onChange={(event) => updateForm('nam_san_xuat', event.target.value ? Number(event.target.value) : null)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Status' : 'Trạng thái'}
              <select value={form.trang_thai} onChange={(event) => updateForm('trang_thai', event.target.value as AircraftOperationalStatus)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                {statuses.map((status) => <option key={status} value={status}>{statusLabel(status, isEnglish)}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Notes (optional)' : 'Ghi chú (không bắt buộc)'}
            <textarea maxLength={1000} rows={3} value={form.ghi_chu ?? ''} onChange={(event) => updateForm('ghi_chu', event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={isSaving}>{editingId === null ? (isEnglish ? 'Register aircraft' : 'Đăng ký máy bay') : (isEnglish ? 'Save changes' : 'Lưu thay đổi')}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
