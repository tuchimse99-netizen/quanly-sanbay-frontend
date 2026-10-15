import { AlertCircle, Loader2, Pencil, Plane, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { SearchInput } from '../components/common/SearchInput'
import { Modal } from '../components/common/Modal'
import { EmptyState } from '../components/common/EmptyState'
import axios from 'axios'
import { api } from '../lib/api'
import type { Flight, FlightStatus, Gate, Runway } from '../types'
import { useAppStore } from '../store/useAppStore'
import { useAuth } from '../auth/AuthProvider'

type FlightForm = Omit<Flight, 'id' | 'ma_cong' | 'ma_duong_bang'> & { ma_cong: string; ma_duong_bang: string }
type FlightResponse = {
  status: 'success' | 'error'
  data?: Flight[]
  message?: string
}
type MutationResponse = {
  status: 'success' | 'error'
  message?: string
}
type GateOptionsResponse = {
  status: 'success' | 'error'
  data?: { gates: Gate[]; runways: Runway[] }
  message?: string
}

const blankFlight: FlightForm = {
  ma_chuyenbay: '',
  hang_hang_khong: '',
  diem_di: '',
  diem_den: '',
  gio_khoihanh: '',
  gio_hacanh: '',
  ma_cong: '',
  ma_duong_bang: '',
  trang_thai: 'Dung gio',
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  if (error instanceof Error) return error.message
  return 'Đã xảy ra lỗi không xác định.'
}

function toDateTimeInput(value: string): string {
  return value.replace(' ', 'T').slice(0, 16)
}

function toSqlDateTime(value: string): string {
  return `${value.slice(0, 16).replace('T', ' ')}:00`
}

export function FlightsPage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const { user } = useAuth()
  const canManageFlights = user?.role === 'Administrator'
  const [flights, setFlights] = useState<Flight[]>([])
  const [gates, setGates] = useState<Gate[]>([])
  const [runways, setRunways] = useState<Runway[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | FlightStatus>('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<FlightForm>(blankFlight)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [gateLoadError, setGateLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const loadFlights = async (): Promise<boolean> => {
    setIsLoading(true)
    setLoadError('')

    try {
      const { data } = await api.get<FlightResponse>('/flight_api.php')
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'API không trả về danh sách chuyến bay hợp lệ.')
      }
      setFlights(data.data)
      return true
    } catch (error) {
      const message = `Không tải được danh sách chuyến bay: ${getErrorMessage(error)}`
      setLoadError(message)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const loadGates = async () => {
    setGateLoadError('')
    try {
      const { data } = await api.get<GateOptionsResponse>('/infrastructure_api.php')
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.gates) || !Array.isArray(data.data.runways)) {
        throw new Error(data.message || 'API không trả về danh sách cổng và đường băng hợp lệ.')
      }
      setGates(data.data.gates)
      setRunways(data.data.runways)
    } catch (error) {
      setGateLoadError(`Không tải được danh sách hạ tầng: ${getErrorMessage(error)}`)
    }
  }

  useEffect(() => {
    void loadFlights()
    void loadGates()
  }, [])

  const filteredFlights = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    return flights.filter((flight) => {
      const matchesSearch = [
        flight.ma_chuyenbay,
        flight.hang_hang_khong,
        flight.diem_di,
        flight.diem_den,
        flight.ma_cong ?? '',
        flight.ma_duong_bang ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch))
      return matchesSearch && (statusFilter === 'All' || flight.trang_thai === statusFilter)
    })
  }, [flights, search, statusFilter])

  const openAddModal = () => {
    setEditing({ ...blankFlight })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEditModal = (flight: Flight) => {
    setEditing({
      ma_chuyenbay: flight.ma_chuyenbay,
      hang_hang_khong: flight.hang_hang_khong,
      diem_di: flight.diem_di,
      diem_den: flight.diem_den,
      gio_khoihanh: toDateTimeInput(flight.gio_khoihanh),
      gio_hacanh: toDateTimeInput(flight.gio_hacanh),
      ma_cong: flight.ma_cong ?? '',
      ma_duong_bang: flight.ma_duong_bang ?? '',
      trang_thai: flight.trang_thai,
    })
    setEditingId(flight.id)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    if (new Date(editing.gio_hacanh) <= new Date(editing.gio_khoihanh)) {
      addToast(isEnglish ? 'Arrival time must be after departure time.' : 'Giờ hạ cánh phải sau giờ khởi hành.', 'error')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...editing,
        ma_chuyenbay: editing.ma_chuyenbay.trim(),
        hang_hang_khong: editing.hang_hang_khong.trim(),
        diem_di: editing.diem_di.trim(),
        diem_den: editing.diem_den.trim(),
        gio_khoihanh: toSqlDateTime(editing.gio_khoihanh),
        gio_hacanh: toSqlDateTime(editing.gio_hacanh),
        ma_cong: editing.ma_cong.trim() || null,
        ma_duong_bang: editing.ma_duong_bang.trim() || null,
      }
      const { data } = await api.post<MutationResponse>('/flight_api.php', payload)
      if (data.status !== 'success') {
        throw new Error(data.message || 'Không thể lưu chuyến bay.')
      }

      setModalOpen(false)
      addToast(editingId === null ? (isEnglish ? 'Flight added.' : 'Đã thêm chuyến bay.') : (isEnglish ? 'Flight updated.' : 'Đã cập nhật chuyến bay.'))
      if (!(await loadFlights())) {
        addToast(isEnglish ? 'The data was saved, but the list could not be refreshed. Please try again.' : 'Dữ liệu đã lưu nhưng danh sách chưa tải lại được. Hãy thử tải lại.', 'error')
      }
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save flight' : 'Không thể lưu chuyến bay'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (deletingId !== null || !window.confirm(isEnglish ? 'Are you sure you want to delete this flight?' : 'Bạn có chắc chắn muốn xóa chuyến bay này?')) return

    setDeletingId(id)
    try {
      const { data } = await api.post<MutationResponse>('/flight_api.php', { action: 'delete', id })
      if (data.status !== 'success') {
        throw new Error(data.message || 'Không thể xóa chuyến bay.')
      }

      addToast(isEnglish ? 'Flight deleted.' : 'Đã xóa chuyến bay.')
      if (!(await loadFlights())) {
        addToast(isEnglish ? 'The data was deleted, but the list could not be refreshed. Please try again.' : 'Dữ liệu đã xóa nhưng danh sách chưa tải lại được. Hãy thử tải lại.', 'error')
      }
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete flight' : 'Không thể xóa chuyến bay'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Flight Management' : 'Quản Lý Chuyến Bay'}
        description={isEnglish ? `${flights.length} flights in the database.` : `Tổng số ${flights.length} chuyến bay trong cơ sở dữ liệu.`}
        actions={
          canManageFlights
            ? <Button icon={<Plus size={17} />} onClick={openAddModal}>{isEnglish ? 'Add flight' : 'Thêm chuyến bay'}</Button>
            : undefined
        }
      />

      {!canManageFlights && (
        <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300">
          {isEnglish ? 'Staff mode: flight schedules are view-only. The airport owner manages schedule creation and changes.' : 'Chế độ nhân viên: chỉ xem lịch chuyến bay. Việc lập và chỉnh sửa lịch do chủ sân bay quản lý.'}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={isEnglish ? 'Search flight number, airline, origin, destination...' : 'Tìm kiếm mã chuyến bay, hãng, điểm đi, điểm đến...'}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'All' | FlightStatus)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="Dung gio">{isEnglish ? 'On time' : 'Đúng giờ'}</option>
            <option value="Hoan">{isEnglish ? 'Delayed' : 'Hoãn'}</option>
            <option value="Huy">{isEnglish ? 'Cancelled' : 'Hủy'}</option>
          </select>
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw size={15} />}
            onClick={() => void loadFlights()}
            loading={isLoading}
          >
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
            {isEnglish ? 'Loading flights...' : 'Đang tải chuyến bay...'}
          </div>
        ) : loadError ? null : filteredFlights.length === 0 ? (
          <EmptyState
            title={flights.length === 0 ? (isEnglish ? 'No flights yet' : 'Chưa có chuyến bay') : (isEnglish ? 'No flights found' : 'Không tìm thấy chuyến bay')}
            description={flights.length === 0 ? (isEnglish ? 'Add a flight to get started.' : 'Thêm chuyến bay mới để bắt đầu quản lý.') : (isEnglish ? 'Try changing your search or filters.' : 'Hãy thử thay đổi từ khóa hoặc bộ lọc.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Flight number' : 'Mã chuyến bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Airline' : 'Hãng hàng không'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Route' : 'Hành trình'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Departure' : 'Khởi hành'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Arrival' : 'Hạ cánh'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Gate' : 'Cổng'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Runway' : 'Đường băng'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  {canManageFlights && <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredFlights.map((flight) => (
                  <tr key={flight.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-3 font-medium">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                          <Plane size={16} />
                        </div>
                        <span>{flight.ma_chuyenbay}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-semibold">{flight.hang_hang_khong}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{flight.diem_di} → {flight.diem_den}</td>
                    <td className="px-5 py-3 text-xs">{flight.gio_khoihanh.replace('T', ' ')}</td>
                    <td className="px-5 py-3 text-xs">{flight.gio_hacanh.replace('T', ' ')}</td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{flight.ma_cong || 'N/A'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{flight.ma_duong_bang || (isEnglish ? 'Unassigned' : 'Chưa gán')}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        flight.trang_thai === 'Dung gio' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' :
                        flight.trang_thai === 'Hoan' ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' :
                        'bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                      }`}>
                        {flight.trang_thai === 'Dung gio' ? (isEnglish ? 'On time' : 'Đúng giờ') : flight.trang_thai === 'Hoan' ? (isEnglish ? 'Delayed' : 'Hoãn') : (isEnglish ? 'Cancelled' : 'Hủy')}
                      </span>
                    </td>
                    {canManageFlights && (
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          icon={<Pencil size={16} />}
                          onClick={() => openEditModal(flight)}
                          aria-label={`${isEnglish ? 'Edit flight' : 'Sửa chuyến bay'} ${flight.ma_chuyenbay}`}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          icon={deletingId === flight.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                          onClick={() => void handleDelete(flight.id)}
                          disabled={deletingId !== null}
                          aria-label={`${isEnglish ? 'Delete flight' : 'Xóa chuyến bay'} ${flight.ma_chuyenbay}`}
                        />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canManageFlights && <Modal
        open={modalOpen}
        onClose={() => {
          if (!isSaving) setModalOpen(false)
        }}
        title={editingId === null ? (isEnglish ? 'Add a new flight' : 'Thêm chuyến bay mới') : (isEnglish ? 'Edit flight details' : 'Sửa thông tin chuyến bay')}
        description={isEnglish ? 'Data is saved to MySQL through flight_api.php.' : 'Dữ liệu được lưu vào MySQL thông qua flight_api.php.'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Flight number' : 'Mã chuyến bay'}
              <input required maxLength={50} value={editing.ma_chuyenbay} onChange={(event) => setEditing({ ...editing, ma_chuyenbay: event.target.value })} placeholder={isEnglish ? 'e.g. VN123' : 'VD: VN123'} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Airline' : 'Hãng hàng không'}
              <input required maxLength={100} value={editing.hang_hang_khong} onChange={(event) => setEditing({ ...editing, hang_hang_khong: event.target.value })} placeholder={isEnglish ? 'e.g. Vietnam Airlines' : 'VD: Vietnam Airlines'} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Origin' : 'Điểm đi'}
              <input required maxLength={100} value={editing.diem_di} onChange={(event) => setEditing({ ...editing, diem_di: event.target.value })} placeholder={isEnglish ? 'e.g. Hanoi (HAN)' : 'VD: Hà Nội (HAN)'} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Destination' : 'Điểm đến'}
              <input required maxLength={100} value={editing.diem_den} onChange={(event) => setEditing({ ...editing, diem_den: event.target.value })} placeholder={isEnglish ? 'e.g. Ho Chi Minh City (SGN)' : 'VD: TP.HCM (SGN)'} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Departure time' : 'Giờ khởi hành'}
              <input required type="datetime-local" value={editing.gio_khoihanh} onChange={(event) => setEditing({ ...editing, gio_khoihanh: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Arrival time' : 'Giờ hạ cánh'}
              <input required type="datetime-local" value={editing.gio_hacanh} onChange={(event) => setEditing({ ...editing, gio_hacanh: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Boarding gate' : 'Cổng lên máy bay'}
              <select value={editing.ma_cong} onChange={(event) => setEditing({ ...editing, ma_cong: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="">{isEnglish ? 'No gate assigned' : 'Chưa phân cổng'}</option>
                {gates.filter((gate) => gate.trang_thai !== 'Bao tri' || gate.ma_cong === editing.ma_cong).map((gate) => (
                  <option key={gate.id} value={gate.ma_cong}>
                    {gate.ma_cong} — {gate.ten_cong} ({gate.trang_thai === 'Dang su dung' ? (isEnglish ? 'In use' : 'Đang sử dụng') : gate.trang_thai === 'Bao tri' ? (isEnglish ? 'Under maintenance' : 'Bảo trì') : (isEnglish ? 'Ready' : 'Sẵn sàng')})
                  </option>
                ))}
              </select>
              {gateLoadError && <span className="mt-1 block text-xs text-rose-600">{gateLoadError}</span>}
              {!gateLoadError && gates.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No gates available. Add a gate in Infrastructure & Gates.' : 'Chưa có cổng. Hãy thêm cổng trong mục Hạ tầng & Cổng.'}</span>}
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Runway' : 'Đường băng'}
              <select value={editing.ma_duong_bang} onChange={(event) => setEditing({ ...editing, ma_duong_bang: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="">{isEnglish ? 'No runway assigned' : 'Chưa phân đường băng'}</option>
                {runways.filter((runway) => runway.trang_thai !== 'Bao tri' || runway.ma_duong_bang === editing.ma_duong_bang).map((runway) => (
                  <option key={runway.id} value={runway.ma_duong_bang}>
                    {runway.ma_duong_bang} — {runway.ten_duong_bang}{runway.trang_thai === 'Bao tri' ? (isEnglish ? ' (Under maintenance)' : ' (Bảo trì)') : (isEnglish ? ' (Ready)' : ' (Sẵn sàng)')}
                  </option>
                ))}
              </select>
              {gateLoadError && <span className="mt-1 block text-xs text-rose-600">{gateLoadError}</span>}
              {!gateLoadError && runways.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No runways available. Add one in Infrastructure & Gates.' : 'Chưa có đường băng. Hãy thêm trong mục Hạ tầng & Cổng.'}</span>}
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Status' : 'Trạng thái'}
              <select value={editing.trang_thai} onChange={(event) => setEditing({ ...editing, trang_thai: event.target.value as FlightStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="Dung gio">{isEnglish ? 'On time' : 'Đúng giờ'}</option>
                <option value="Hoan">{isEnglish ? 'Delayed' : 'Hoãn'}</option>
                <option value="Huy">{isEnglish ? 'Cancelled' : 'Hủy'}</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={isSaving}>{editingId === null ? (isEnglish ? 'Save flight' : 'Lưu chuyến bay') : (isEnglish ? 'Update flight' : 'Cập nhật chuyến bay')}</Button>
          </div>
        </form>
      </Modal>}
    </>
  )
}
