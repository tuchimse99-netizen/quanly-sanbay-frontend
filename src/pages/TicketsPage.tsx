import { AlertCircle, Check, Loader2, Pencil, Plus, RefreshCw, Search, Ticket as TicketIcon, Trash2, X } from 'lucide-react'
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
import type { Flight, Passenger, Ticket, TicketStatus } from '../types'

type TicketForm = {
  ma_chuyenbay: string
  ma_hk: string
  so_ghe: string
  gia_ve: string
}
type TicketResponse = { status: 'success' | 'error'; data?: Ticket[]; message?: string }
type OptionsResponse<T> = { status: 'success' | 'error'; data?: T[]; message?: string }
type MutationResponse = { status: 'success' | 'error'; message?: string }
type StatusFilter = 'All' | TicketStatus

const blankTicket: TicketForm = { ma_chuyenbay: '', ma_hk: '', so_ghe: '', gia_ve: '' }

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function statusLabel(status: TicketStatus): string {
  if (status === 'Da dat') return 'Đã đặt'
  if (status === 'Da check-in') return 'Đã check-in'
  return 'Đã hủy'
}

function formatDate(value: string | null): string {
  if (!value) return 'Chưa cập nhật'
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

function isUpcoming(value: string): boolean {
  return new Date(value.replace(' ', 'T')).getTime() > Date.now()
}

export function TicketsPage() {
  const addToast = useAppStore((state) => state.addToast)
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [flights, setFlights] = useState<Flight[]>([])
  const [passengers, setPassengers] = useState<Passenger[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<TicketForm>(blankTicket)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const loadData = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const [ticketResponse, flightResponse, passengerResponse] = await Promise.all([
        api.get<TicketResponse>('/ticket_api.php'),
        api.get<OptionsResponse<Flight>>('/flight_api.php'),
        api.get<OptionsResponse<Passenger>>('/passenger_api.php'),
      ])
      if (ticketResponse.data.status !== 'success' || !Array.isArray(ticketResponse.data.data)) {
        throw new Error(ticketResponse.data.message || 'API không trả về danh sách vé hợp lệ.')
      }
      if (flightResponse.data.status !== 'success' || !Array.isArray(flightResponse.data.data)) {
        throw new Error(flightResponse.data.message || 'Không tải được danh sách chuyến bay.')
      }
      if (passengerResponse.data.status !== 'success' || !Array.isArray(passengerResponse.data.data)) {
        throw new Error(passengerResponse.data.message || 'Không tải được danh sách hành khách.')
      }
      setTickets(ticketResponse.data.data)
      setFlights(flightResponse.data.data)
      setPassengers(passengerResponse.data.data)
    } catch (error) {
      setLoadError(`Không tải được dữ liệu vé: ${getErrorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return tickets.filter((ticket) => {
      const matchesSearch = [
        ticket.ma_ve,
        ticket.ma_dat_cho,
        ticket.ma_chuyenbay,
        ticket.ma_hk,
        ticket.ho_ten,
        ticket.so_ghe,
      ].some((value) => value.toLocaleLowerCase().includes(query))
      return matchesSearch && (statusFilter === 'All' || ticket.trang_thai === statusFilter)
    })
  }, [tickets, search, statusFilter])

  const openCreate = () => {
    setEditing({ ...blankTicket })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEdit = (ticket: Ticket) => {
    setEditing({
      ma_chuyenbay: ticket.ma_chuyenbay,
      ma_hk: ticket.ma_hk,
      so_ghe: ticket.so_ghe,
      gia_ve: String(ticket.gia_ve),
    })
    setEditingId(ticket.id)
    setModalOpen(true)
  }

  const saveTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    setIsSaving(true)
    try {
      const payload = {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...editing,
        so_ghe: editing.so_ghe.trim().toUpperCase(),
        gia_ve: Number(editing.gia_ve),
      }
      const { data } = await api.post<MutationResponse>('/ticket_api.php', payload)
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu vé.')
      setModalOpen(false)
      addToast(data.message || (editingId === null ? 'Đã tạo vé.' : 'Đã cập nhật vé.'))
      await loadData()
    } catch (error) {
      addToast(`Không thể lưu vé: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const performAction = async (ticket: Ticket, action: 'check_in' | 'cancel' | 'delete') => {
    if (busyId !== null) return
    const message = action === 'check_in'
      ? `Xác nhận check-in cho ${ticket.ho_ten} (${ticket.ma_ve})?`
      : action === 'cancel'
        ? `Bạn có chắc muốn hủy vé ${ticket.ma_ve}?`
        : `Bạn có chắc muốn xóa vé ${ticket.ma_ve}?`
    if (!window.confirm(message)) return

    setBusyId(ticket.id)
    try {
      const { data } = await api.post<MutationResponse>('/ticket_api.php', { action, id: ticket.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xử lý vé.')
      addToast(data.message || 'Đã cập nhật vé.')
      await loadData()
    } catch (error) {
      addToast(`Không thể xử lý vé: ${getErrorMessage(error)}`, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const activePassengers = passengers.filter((passenger) => passenger.trang_thai === 'Active')
  const eligiblePassengers = [...activePassengers]
  if (editing.ma_hk && !eligiblePassengers.some((passenger) => passenger.ma_hk === editing.ma_hk)) {
    const current = passengers.find((passenger) => passenger.ma_hk === editing.ma_hk)
    if (current) eligiblePassengers.push(current)
  }
  const availableFlights = flights.filter((flight) => flight.trang_thai !== 'Huy' && isUpcoming(flight.gio_khoihanh))
  const eligibleFlights = [...availableFlights]
  if (editing.ma_chuyenbay && !eligibleFlights.some((flight) => flight.ma_chuyenbay === editing.ma_chuyenbay)) {
    const current = flights.find((flight) => flight.ma_chuyenbay === editing.ma_chuyenbay)
    if (current) eligibleFlights.push(current)
  }

  return (
    <>
      <PageHeader
        title="Vé & Check-in"
        description={`Quản lý ${tickets.length} vé, mã đặt chỗ, ghế ngồi và thủ tục check-in.`}
        actions={<Button icon={<Plus size={17} />} onClick={openCreate}>Tạo vé</Button>}
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm vé, PNR, chuyến bay, hành khách, ghế..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Lọc trạng thái vé"
          >
            <option value="All">Tất cả trạng thái</option>
            <option value="Da dat">Đã đặt</option>
            <option value="Da check-in">Đã check-in</option>
            <option value="Da huy">Đã hủy</option>
          </select>
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadData()} loading={isLoading}>
            Tải lại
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
            Đang tải vé...
          </div>
        ) : loadError ? null : filteredTickets.length === 0 ? (
          <EmptyState title={tickets.length === 0 ? 'Chưa có vé' : 'Không tìm thấy vé'} description={tickets.length === 0 ? 'Tạo vé mới cho chuyến bay sắp khởi hành.' : 'Thử thay đổi từ khóa hoặc bộ lọc.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">Vé / PNR</th>
                  <th className="px-5 py-3">Chuyến bay</th>
                  <th className="px-5 py-3">Hành khách</th>
                  <th className="px-5 py-3">Ghế</th>
                  <th className="px-5 py-3">Giá vé</th>
                  <th className="px-5 py-3">Ngày đặt</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4">
                      <span className="block font-semibold text-slate-900 dark:text-white">{ticket.ma_ve}</span>
                      <span className="text-xs text-slate-500">PNR: {ticket.ma_dat_cho}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-semibold">{ticket.ma_chuyenbay}</span>
                      <span className="text-xs text-slate-500">{ticket.diem_di} → {ticket.diem_den}</span>
                      <span className="block text-xs text-slate-500">{formatDate(ticket.gio_khoihanh)}{ticket.ma_cong ? ` · Cổng ${ticket.ma_cong}` : ''}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-medium">{ticket.ho_ten}</span>
                      <span className="text-xs text-slate-500">{ticket.ma_hk}</span>
                    </td>
                    <td className="px-5 py-4 font-mono font-semibold">{ticket.so_ghe}</td>
                    <td className="px-5 py-4">{formatPrice(ticket.gia_ve)}</td>
                    <td className="px-5 py-4">{formatDate(ticket.ngay_dat)}</td>
                    <td className="px-5 py-4"><Badge value={statusLabel(ticket.trang_thai)} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {ticket.trang_thai === 'Da dat' && isUpcoming(ticket.gio_khoihanh) && (
                          <Button type="button" variant="ghost" size="sm" icon={busyId === ticket.id ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} disabled={busyId !== null} onClick={() => void performAction(ticket, 'check_in')} aria-label={`Check-in ${ticket.ma_ve}`} />
                        )}
                        {ticket.trang_thai === 'Da dat' && (
                          <>
                            <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(ticket)} aria-label={`Sửa ${ticket.ma_ve}`} />
                            <Button type="button" variant="ghost" size="sm" icon={<X size={16} />} disabled={busyId !== null} onClick={() => void performAction(ticket, 'cancel')} aria-label={`Hủy ${ticket.ma_ve}`} />
                            <Button type="button" variant="ghost" size="sm" icon={busyId === ticket.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={busyId !== null} onClick={() => void performAction(ticket, 'delete')} aria-label={`Xóa ${ticket.ma_ve}`} />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <TicketIcon size={15} />
        Chỉ vé đã đặt mới có thể check-in, chỉnh sửa hoặc hủy. Vé đã check-in và đã hủy được giữ để bảo toàn lịch sử.
      </p>

      <Modal
        open={modalOpen}
        onClose={() => { if (!isSaving) setModalOpen(false) }}
        title={editingId === null ? 'Tạo vé máy bay' : 'Cập nhật vé'}
        description="Vé được gắn với một chuyến bay và một hồ sơ hành khách."
      >
        <form onSubmit={saveTicket} className="space-y-4">
          <label className="block text-sm font-medium">
            Chuyến bay
            <select required value={editing.ma_chuyenbay} onChange={(event) => setEditing({ ...editing, ma_chuyenbay: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="">Chọn chuyến bay</option>
              {eligibleFlights.map((flight) => (
                <option key={flight.id} value={flight.ma_chuyenbay}>{flight.ma_chuyenbay} · {flight.diem_di} → {flight.diem_den} · {formatDate(flight.gio_khoihanh)}</option>
              ))}
            </select>
            {availableFlights.length === 0 && <span className="mt-1 block text-xs text-amber-600">Không có chuyến bay sắp khởi hành và chưa bị hủy.</span>}
          </label>
          <label className="block text-sm font-medium">
            Hành khách
            <select required value={editing.ma_hk} onChange={(event) => setEditing({ ...editing, ma_hk: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="">Chọn hành khách</option>
              {eligiblePassengers.map((passenger) => <option key={passenger.id} value={passenger.ma_hk}>{passenger.ma_hk} · {passenger.ho_ten}{passenger.trang_thai === 'Inactive' ? ' (Ngừng hoạt động)' : ''}</option>)}
            </select>
            {activePassengers.length === 0 && <span className="mt-1 block text-xs text-amber-600">Chưa có hồ sơ hành khách đang hoạt động.</span>}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Số ghế
              <input required maxLength={10} value={editing.so_ghe} onChange={(event) => setEditing({ ...editing, so_ghe: event.target.value.toUpperCase() })} placeholder="VD: 12A" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 uppercase dark:border-slate-700 dark:bg-slate-800" />
            </label>
            <label className="block text-sm font-medium">
              Giá vé (VND)
              <input required type="number" min="0" max="9999999999.99" step="0.01" value={editing.gia_ve} onChange={(event) => setEditing({ ...editing, gia_ve: event.target.value })} placeholder="1500000" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </label>
          </div>
          <p className="text-xs text-slate-500">Mã vé, PNR và ngày đặt được hệ thống tự tạo.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit" loading={isSaving}>{editingId === null ? 'Tạo vé' : 'Lưu thay đổi'}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
