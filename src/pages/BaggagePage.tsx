import { AlertCircle, ArrowRight, Check, Luggage, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { SearchInput } from '../components/common/SearchInput'
import { api } from '../lib/api'
import { CHECKED_BAGGAGE_ALLOWANCE_KG } from '../lib/seatConfiguration'
import { useAppStore } from '../store/useAppStore'
import type { Ticket } from '../types'

type BaggageType = 'Ky gui' | 'Xach tay'
type BaggageStatus = 'Chua tiep nhan' | 'Da tiep nhan' | 'Da len may bay' | 'Da hoan thanh chuyen bay' | 'That lac'
type WeightFilter = 'All' | '10' | '20' | '30'
type Baggage = {
  id: number
  ma_hanh_ly: string
  ve_maybay_id: number
  loai: BaggageType
  trong_luong: number
  trang_thai: BaggageStatus
  ghi_chu: string | null
  ma_ve: string
  ma_dat_cho: string
  ma_chuyenbay: string
  ma_hk: string
  hang_ve: Ticket['hang_ve']
  so_ghe: string
  trang_thai_ve: Ticket['trang_thai']
  ho_ten: string
  diem_di: string
  diem_den: string
  gio_khoihanh: string
  ngay_tao: string
}
type BaggageResponse = {
  status: 'success' | 'error'
  data?: Array<Omit<Baggage, 'trang_thai'> & { trang_thai: string }>
  message?: string
}
type TicketResponse = { status: 'success' | 'error'; data?: Ticket[]; message?: string }
type MutationResponse = { status: 'success' | 'error'; message?: string }
type BaggageForm = {
  ve_maybay_id: number | ''
  loai: BaggageType
  trong_luong: string
  trang_thai: BaggageStatus
  ghi_chu: string
}

const blankForm: BaggageForm = {
  ve_maybay_id: '',
  loai: 'Ky gui',
  trong_luong: '',
  trang_thai: 'Chua tiep nhan',
  ghi_chu: '',
}
const baggageStatuses: BaggageStatus[] = ['Chua tiep nhan', 'Da tiep nhan', 'Da len may bay', 'Da hoan thanh chuyen bay', 'That lac']
const allowedBaggageTransitions: Record<BaggageStatus, BaggageStatus[]> = {
  'Chua tiep nhan': ['Da tiep nhan'],
  'Da tiep nhan': ['Da len may bay'],
  'Da len may bay': ['Da hoan thanh chuyen bay', 'That lac'],
  'Da hoan thanh chuyen bay': ['That lac'],
  'That lac': ['Da hoan thanh chuyen bay'],
}
const nextBaggageStatus: Record<BaggageStatus, BaggageStatus | null> = {
  'Chua tiep nhan': 'Da tiep nhan',
  'Da tiep nhan': 'Da len may bay',
  'Da len may bay': 'Da hoan thanh chuyen bay',
  'Da hoan thanh chuyen bay': 'That lac',
  'That lac': 'Da hoan thanh chuyen bay',
}
const emptyStatusCounts: Record<BaggageStatus, number> = {
  'Chua tiep nhan': 0,
  'Da tiep nhan': 0,
  'Da len may bay': 0,
  'Da hoan thanh chuyen bay': 0,
  'That lac': 0,
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function normalizeBaggageStatus(status: string): BaggageStatus {
  const normalized = ['Da giao khach', 'Đã giao khách'].includes(status)
    ? 'Da hoan thanh chuyen bay'
    : status
  const knownStatus = baggageStatuses.find((candidate) => candidate === normalized)
  if (!knownStatus) throw new Error(`API trả về trạng thái hành lý không hỗ trợ: ${status}`)
  return knownStatus
}

function statusLabel(status: string, isEnglish: boolean): string {
  const normalized = ['Da giao khach', 'Đã giao khách'].includes(status)
    ? 'Da hoan thanh chuyen bay'
    : status
  const labels: Record<BaggageStatus, { vi: string; en: string }> = {
    'Chua tiep nhan': { vi: 'Chưa tiếp nhận', en: 'Not received' },
    'Da tiep nhan': { vi: 'Đã tiếp nhận', en: 'Received' },
    'Da len may bay': { vi: 'Đã lên máy bay', en: 'Loaded' },
    'Da hoan thanh chuyen bay': { vi: 'Đã hoàn thành chuyến bay', en: 'Flight completed' },
    'That lac': { vi: 'Thất lạc', en: 'Lost' },
  }
  const knownStatus = baggageStatuses.find((candidate) => candidate === normalized)
  return knownStatus
    ? labels[knownStatus][isEnglish ? 'en' : 'vi']
    : (isEnglish ? 'Unknown status' : 'Trạng thái không xác định')
}

function ticketOption(ticket: Ticket): string {
  return `${ticket.ma_ve} · ${ticket.ho_ten} · ${ticket.ma_chuyenbay} · ${ticket.so_ghe}`
}

function ticketClassLabel(ticketClass: Ticket['hang_ve'], isEnglish: boolean): string {
  const labels: Record<Ticket['hang_ve'], { vi: string; en: string }> = {
    'Thuong gia': { vi: 'Thương gia', en: 'Business' },
    'Pho thong dac biet': { vi: 'Phổ thông đặc biệt', en: 'Premium economy' },
    'Pho thong': { vi: 'Phổ thông', en: 'Economy' },
  }
  return labels[ticketClass][isEnglish ? 'en' : 'vi']
}

export function BaggagePage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const [baggage, setBaggage] = useState<Baggage[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | BaggageStatus>('All')
  const [flightFilter, setFlightFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState<'All' | BaggageType>('All')
  const [weightFilter, setWeightFilter] = useState<WeightFilter>('All')
  const [recordedDateFilter, setRecordedDateFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<BaggageForm>({ ...blankForm })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null)

  const loadData = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const [baggageResponse, ticketResponse] = await Promise.all([
        api.get<BaggageResponse>('/baggage_api.php'),
        api.get<TicketResponse>('/ticket_api.php'),
      ])
      if (baggageResponse.data.status !== 'success' || !Array.isArray(baggageResponse.data.data)) {
        throw new Error(baggageResponse.data.message || 'API không trả về danh sách hành lý hợp lệ.')
      }
      if (ticketResponse.data.status !== 'success' || !Array.isArray(ticketResponse.data.data)) {
        throw new Error(ticketResponse.data.message || 'API không trả về danh sách vé hợp lệ.')
      }
      const normalizedBaggage = baggageResponse.data.data.map((item) => ({
        ...item,
        trang_thai: normalizeBaggageStatus(item.trang_thai),
      }))
      setBaggage(normalizedBaggage)
      setTickets(ticketResponse.data.data)
    } catch (error) {
      setBaggage([])
      setTickets([])
      setLoadError(`Không tải được dữ liệu hành lý: ${getErrorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const filteredBaggage = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return baggage.filter((item) => (
      (statusFilter === 'All' || item.trang_thai === statusFilter)
      && (flightFilter === 'All' || item.ma_chuyenbay === flightFilter)
      && (typeFilter === 'All' || item.loai === typeFilter)
      && (weightFilter === 'All'
        || (weightFilter === '10' && CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve] <= 10)
        || (weightFilter === '20' && CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve] > 10 && CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve] <= 20)
        || (weightFilter === '30' && CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve] > 20 && CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve] <= 30))
      && (!recordedDateFilter || item.ngay_tao.slice(0, 10) === recordedDateFilter)
      && [
        item.ma_hanh_ly,
        item.ma_ve,
        item.ho_ten,
        item.ma_chuyenbay,
        item.so_ghe,
      ].some((value) => value.toLocaleLowerCase().includes(query))
    ))
  }, [baggage, search, statusFilter, flightFilter, typeFilter, weightFilter, recordedDateFilter])

  const baggageFlights = useMemo(
    () => [...new Map(baggage.map((item) => [item.ma_chuyenbay, item])).values()]
      .sort((left, right) => left.ma_chuyenbay.localeCompare(right.ma_chuyenbay)),
    [baggage],
  )

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('All')
    setFlightFilter('All')
    setTypeFilter('All')
    setWeightFilter('All')
    setRecordedDateFilter('')
  }
  const hasActiveFilters = Boolean(
    search.trim()
    || statusFilter !== 'All'
    || flightFilter !== 'All'
    || typeFilter !== 'All'
    || weightFilter !== 'All'
    || recordedDateFilter
  )

  const baggageStatusCounts = useMemo(() => baggage.reduce((counts, item) => {
    counts[item.trang_thai] += 1
    return counts
  }, { ...emptyStatusCounts }), [baggage])

  const checkedBaggageTotals = useMemo(() => baggage.reduce((totals, item) => {
    if (item.loai === 'Ky gui') {
      totals.set(item.ve_maybay_id, (totals.get(item.ve_maybay_id) ?? 0) + item.trong_luong)
    }
    return totals
  }, new Map<number, number>()), [baggage])

  const openCreate = () => {
    setForm({ ...blankForm })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEdit = (item: Baggage) => {
    setForm({
      ve_maybay_id: item.ve_maybay_id,
      loai: item.loai,
      trong_luong: String(item.trong_luong),
      trang_thai: item.trang_thai,
      ghi_chu: item.ghi_chu ?? '',
    })
    setEditingId(item.id)
    setModalOpen(true)
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving || (editingId === null && form.ve_maybay_id === '')) return
    if (isOverBaggageAllowance) {
      addToast(isEnglish
        ? 'Checked baggage exceeds the ticket allowance. Ask the passenger to reduce the weight or cancel the ticket according to policy.'
        : 'Tổng hành lý ký gửi vượt hạn mức vé. Vui lòng báo khách giảm cân nặng hoặc hủy vé theo chính sách.', 'error')
      return
    }
    setSaving(true)
    try {
      const { data } = await api.post<MutationResponse>('/baggage_api.php', {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...(editingId === null ? { ve_maybay_id: form.ve_maybay_id } : {}),
        loai: form.loai,
        trong_luong: Number(form.trong_luong),
        trang_thai: form.trang_thai,
        ghi_chu: form.ghi_chu.trim() || null,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu thông tin hành lý.')
      setModalOpen(false)
      addToast(data.message || (isEnglish ? 'Baggage saved.' : 'Đã lưu thông tin hành lý.'))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save' : 'Không thể lưu'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (item: Baggage) => {
    if (deletingId !== null) return
    if (!window.confirm(isEnglish
      ? `Delete baggage record ${item.ma_hanh_ly}? Only unreceived baggage can be deleted.`
      : `Xóa bản ghi hành lý ${item.ma_hanh_ly}? Chỉ hành lý chưa tiếp nhận mới được xóa.`)) return
    setDeletingId(item.id)
    try {
      const { data } = await api.post<MutationResponse>('/baggage_api.php', { action: 'delete', id: item.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xóa bản ghi hành lý.')
      addToast(data.message || (isEnglish ? 'Baggage record deleted.' : 'Đã xóa bản ghi hành lý.'))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to delete' : 'Không thể xóa'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setDeletingId(null)
    }
  }

  const updateStatus = async (item: Baggage, nextStatus: BaggageStatus) => {
    if (updatingStatusId !== null) return
    if (nextStatus === 'Da len may bay' && item.trang_thai_ve !== 'Da check-in') {
      addToast(isEnglish
        ? 'Baggage can only be loaded after its ticket has checked in.'
        : 'Chỉ được đưa hành lý lên máy bay khi vé tương ứng đã check-in.', 'error')
      return
    }
    setUpdatingStatusId(item.id)
    try {
      const { data } = await api.post<MutationResponse>('/baggage_api.php', {
        action: 'update',
        id: item.id,
        loai: item.loai,
        trong_luong: item.trong_luong,
        trang_thai: nextStatus,
        ghi_chu: item.ghi_chu,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể cập nhật trạng thái hành lý.')
      addToast(data.message || (isEnglish ? 'Baggage status updated.' : 'Đã cập nhật trạng thái hành lý.'))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to update status' : 'Không thể cập nhật trạng thái'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setUpdatingStatusId(null)
    }
  }

  const advanceStatus = async (item: Baggage) => {
    const nextStatus = nextBaggageStatus[item.trang_thai]
    if (!nextStatus || nextStatus === 'That lac' || item.trang_thai === 'That lac') return
    await updateStatus(item, nextStatus)
  }

  const availableTickets = tickets.filter((ticket) => ticket.trang_thai !== 'Da huy')
  const editingBaggage = baggage.find((item) => item.id === editingId)
  const selectedTicketId = editingId === null ? form.ve_maybay_id : editingBaggage?.ve_maybay_id ?? ''
  const selectedTicket = selectedTicketId === ''
    ? undefined
    : tickets.find((ticket) => ticket.id === selectedTicketId)
  const selectedTicketClass = selectedTicket?.hang_ve ?? editingBaggage?.hang_ve
  const baggageAllowance = selectedTicketClass
    ? CHECKED_BAGGAGE_ALLOWANCE_KG[selectedTicketClass]
    : null
  const currentCheckedWeight = selectedTicketId === ''
    ? 0
    : checkedBaggageTotals.get(selectedTicketId) ?? 0
  const checkedWeightWithoutCurrent = currentCheckedWeight
    - (editingBaggage?.loai === 'Ky gui' ? editingBaggage.trong_luong : 0)
  const enteredWeight = Number(form.trong_luong)
  const checkedWeightAfterSave = checkedWeightWithoutCurrent
    + (form.loai === 'Ky gui' && Number.isFinite(enteredWeight) && enteredWeight > 0 ? enteredWeight : 0)
  const isOverBaggageAllowance = baggageAllowance !== null
    && checkedWeightAfterSave > baggageAllowance + 0.000001
  const editableStatuses = editingBaggage
    ? [editingBaggage.trang_thai, ...allowedBaggageTransitions[editingBaggage.trang_thai]]
      .filter((status) => status !== 'Da len may bay'
        || status === editingBaggage.trang_thai
        || (selectedTicket?.trang_thai ?? editingBaggage.trang_thai_ve) === 'Da check-in')
    : []

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Baggage Management' : 'Quản lý hành lý'}
        description={isEnglish
          ? 'Track each bag against its passenger ticket, flight, weight, and handling status.'
          : 'Theo dõi từng kiện hành lý theo vé, hành khách, chuyến bay, cân nặng và trạng thái xử lý.'}
        actions={<Button icon={<Plus size={17} />} onClick={openCreate}>{isEnglish ? 'Add baggage' : 'Ghi nhận hành lý'}</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {baggageStatuses.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter((current) => current === status ? 'All' : status)}
            className={`rounded-xl border px-4 py-3 text-left transition-colors ${
              statusFilter === status
                ? 'border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/30'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <span className="block text-xs text-slate-500">{statusLabel(status, isEnglish)}</span>
            <span className="mt-1 block text-2xl font-bold text-slate-900 dark:text-white">{baggageStatusCounts[status]}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sm:col-span-2">
          <SearchInput value={search} onChange={setSearch} placeholder={isEnglish ? 'Search tag, ticket, passenger, or flight...' : 'Tìm mã hành lý, vé, hành khách hoặc chuyến bay...'} />
        </div>
        <select
          value={flightFilter}
          onChange={(event) => setFlightFilter(event.target.value)}
          aria-label={isEnglish ? 'Filter by flight' : 'Lọc theo chuyến bay'}
          className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="All">{isEnglish ? 'All flights' : 'Tất cả chuyến bay'}</option>
          {baggageFlights.map((flight) => (
            <option key={flight.ma_chuyenbay} value={flight.ma_chuyenbay}>
              {flight.ma_chuyenbay} - {flight.diem_di} → {flight.diem_den}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value as 'All' | BaggageType)}
          aria-label={isEnglish ? 'Filter by baggage type' : 'Lọc theo loại hành lý'}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="All">{isEnglish ? 'All types' : 'Tất cả loại'}</option>
          <option value="Ky gui">{isEnglish ? 'Checked baggage' : 'Ký gửi'}</option>
          <option value="Xach tay">{isEnglish ? 'Carry-on' : 'Xách tay'}</option>
        </select>
        <select
          value={weightFilter}
          onChange={(event) => setWeightFilter(event.target.value as WeightFilter)}
          aria-label={isEnglish ? 'Filter by standard weight allowance' : 'Lọc theo mức cân nặng chuẩn'}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="All">{isEnglish ? 'All weight allowances' : 'Tất cả cân nặng'}</option>
          <option value="10">{isEnglish ? 'Up to 10 kg' : 'Dưới hoặc bằng 10 kg'}</option>
          <option value="20">{isEnglish ? '10.1 to 20 kg' : 'Từ 10.1 đến 20 kg'}</option>
          <option value="30">{isEnglish ? '20.1 to 30 kg' : 'Từ 20.1 đến 30 kg'}</option>
        </select>
        <input
          type="date"
          value={recordedDateFilter}
          onChange={(event) => setRecordedDateFilter(event.target.value)}
          aria-label={isEnglish ? 'Filter by recorded date' : 'Lọc theo ngày ghi nhận'}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as 'All' | BaggageStatus)}
          aria-label={isEnglish ? 'Filter baggage by status' : 'Lọc hành lý theo trạng thái'}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="All">{isEnglish ? 'All baggage statuses' : 'Tất cả trạng thái hành lý'}</option>
          {baggageStatuses.map((status) => <option key={status} value={status}>{statusLabel(status, isEnglish)}</option>)}
        </select>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={resetFilters}>
            {isEnglish ? 'Reset filters' : 'Đặt lại bộ lọc'}
          </Button>
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadData()} loading={isLoading}>
            {isEnglish ? 'Refresh' : 'Tải lại'}
          </Button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-slate-500" role="status">{isEnglish ? 'Loading baggage...' : 'Đang tải dữ liệu hành lý...'}</div>
        ) : loadError ? null : filteredBaggage.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? (isEnglish ? 'No matching baggage' : 'Không tìm thấy hành lý') : (isEnglish ? 'No baggage recorded' : 'Chưa có hành lý được ghi nhận')}
            description={isEnglish ? 'Add a baggage record and link it to a valid ticket.' : 'Thêm bản ghi hành lý và liên kết với vé hợp lệ.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Baggage tag' : 'Mã hành lý'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Passenger / ticket' : 'Hành khách / vé'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Flight / seat' : 'Chuyến bay / ghế'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Type / weight' : 'Loại / cân nặng'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredBaggage.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-4 font-mono font-semibold">{item.ma_hanh_ly}</td>
                    <td className="px-5 py-4">
                      <div className="font-medium">{item.ho_ten}</div>
                      <div className="text-xs text-slate-500">{item.ma_ve} · {item.ma_dat_cho}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium">{item.ma_chuyenbay} · {item.so_ghe}</div>
                      <div className="text-xs text-slate-500">{item.diem_di} → {item.diem_den}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div>{item.loai === 'Ky gui' ? (isEnglish ? 'Checked' : 'Ký gửi') : (isEnglish ? 'Carry-on' : 'Xách tay')}</div>
                      <div className="text-xs text-slate-500">{item.trong_luong.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')} kg</div>
                      {item.loai === 'Ky gui' && (
                        <div className="text-xs text-slate-500">
                          {isEnglish ? 'Ticket total' : 'Tổng theo vé'}: {(checkedBaggageTotals.get(item.ve_maybay_id) ?? 0).toLocaleString(isEnglish ? 'en-US' : 'vi-VN')} / {CHECKED_BAGGAGE_ALLOWANCE_KG[item.hang_ve]} kg
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4"><Badge value={statusLabel(item.trang_thai, isEnglish)} /></td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-1">
                        {item.trang_thai === 'That lac' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            icon={<Check size={15} />}
                            disabled={updatingStatusId !== null}
                            loading={updatingStatusId === item.id}
                            onClick={() => void updateStatus(item, 'Da hoan thanh chuyen bay')}
                          >
                            {isEnglish ? 'Found / complete' : 'Đã tìm thấy / Hoàn tất'}
                          </Button>
                        ) : (
                          <>
                            {nextBaggageStatus[item.trang_thai] && nextBaggageStatus[item.trang_thai] !== 'That lac' && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                icon={<ArrowRight size={16} />}
                                disabled={updatingStatusId !== null}
                                loading={updatingStatusId === item.id}
                                onClick={() => void advanceStatus(item)}
                                aria-label={isEnglish
                                  ? `Advance ${item.ma_hanh_ly} to ${statusLabel(nextBaggageStatus[item.trang_thai]!, true)}`
                                  : `Chuyển ${item.ma_hanh_ly} sang ${statusLabel(nextBaggageStatus[item.trang_thai]!, false)}`}
                              />
                            )}
                            {(item.trang_thai === 'Da len may bay' || item.trang_thai === 'Da hoan thanh chuyen bay') && (
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                icon={<AlertCircle size={15} />}
                                disabled={updatingStatusId !== null}
                                loading={updatingStatusId === item.id}
                                onClick={() => void updateStatus(item, 'That lac')}
                              >
                                {isEnglish ? 'Report lost' : 'Báo thất lạc'}
                              </Button>
                            )}
                          </>
                        )}
                        <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(item)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${item.ma_hanh_ly}`} />
                        {item.trang_thai === 'Chua tiep nhan' && (
                          <Button type="button" variant="ghost" size="sm" icon={<Trash2 size={16} />} disabled={deletingId !== null} loading={deletingId === item.id} onClick={() => void remove(item)} aria-label={`${isEnglish ? 'Delete' : 'Xóa'} ${item.ma_hanh_ly}`} />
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

      <Modal
        open={modalOpen}
        onClose={() => { if (!saving) setModalOpen(false) }}
        title={editingId === null ? (isEnglish ? 'Record baggage' : 'Ghi nhận hành lý') : (isEnglish ? 'Update baggage' : 'Cập nhật hành lý')}
        description={isEnglish ? 'A baggage record is associated with one passenger ticket.' : 'Mỗi bản ghi hành lý được liên kết với một vé của hành khách.'}
      >
        <form onSubmit={save} className="space-y-4">
          {editingId === null ? (
            <label className="block text-sm font-medium">
              {isEnglish ? 'Passenger ticket' : 'Vé hành khách'}
              <select required value={form.ve_maybay_id} onChange={(event) => setForm({ ...form, ve_maybay_id: event.target.value ? Number(event.target.value) : '' })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="">{isEnglish ? 'Select a ticket' : 'Chọn vé'}</option>
                {availableTickets.map((ticket) => <option key={ticket.id} value={ticket.id}>{ticketOption(ticket)}</option>)}
              </select>
              {availableTickets.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No valid tickets available.' : 'Không có vé hợp lệ để liên kết.'}</span>}
            </label>
          ) : (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800">
              {baggage.find((item) => item.id === editingId)?.ma_ve} · {baggage.find((item) => item.id === editingId)?.ho_ten}
            </div>
          )}
          {selectedTicketClass && baggageAllowance !== null && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
              <strong>{ticketClassLabel(selectedTicketClass, isEnglish)}</strong>
              <span> · {isEnglish ? 'Checked baggage allowance' : 'Hạn mức hành lý ký gửi'}: {baggageAllowance} kg</span>
              <div className="mt-1 text-xs">
                {isEnglish ? 'Checked baggage total after this record' : 'Tổng hành lý ký gửi sau khi ghi nhận'}: {checkedWeightAfterSave.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')} / {baggageAllowance} kg
                <span className="block">{isEnglish ? 'Carry-on baggage is not included in this checked-baggage limit.' : 'Hạn mức này chỉ áp dụng cho hành lý ký gửi, không tính hành lý xách tay.'}</span>
              </div>
            </div>
          )}
          <label className="block text-sm font-medium">
            {isEnglish ? 'Baggage type' : 'Loại hành lý'}
            <select value={form.loai} onChange={(event) => setForm({ ...form, loai: event.target.value as BaggageType })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="Ky gui">{isEnglish ? 'Checked baggage' : 'Hành lý ký gửi'}</option>
              <option value="Xach tay">{isEnglish ? 'Carry-on baggage' : 'Hành lý xách tay'}</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Weight (kg)' : 'Trọng lượng (kg)'}
            <input required type="number" min="0.01" max="500" step="0.01" value={form.trong_luong} onChange={(event) => setForm({ ...form, trong_luong: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          {isOverBaggageAllowance && baggageAllowance !== null && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
              {isEnglish
                ? `Total checked baggage would be ${checkedWeightAfterSave.toLocaleString('en-US')} kg, above the ${baggageAllowance} kg allowance. Ask the passenger to reduce the weight or cancel the ticket according to policy; this record cannot be saved over the limit.`
                : `Tổng hành lý ký gửi sẽ là ${checkedWeightAfterSave.toLocaleString('vi-VN')} kg, vượt hạn mức ${baggageAllowance} kg. Báo khách giảm cân nặng hoặc hủy vé theo chính sách; không thể ghi nhận khi còn vượt mức.`}
            </div>
          )}
          {editingId !== null && (
            <label className="block text-sm font-medium">
              {isEnglish ? 'Handling status' : 'Trạng thái xử lý'}
              <select value={form.trang_thai} onChange={(event) => setForm({ ...form, trang_thai: event.target.value as BaggageStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                {editableStatuses.map((status) => <option key={status} value={status}>{statusLabel(status, isEnglish)}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm font-medium">
            {isEnglish ? 'Notes' : 'Ghi chú'}
            <textarea maxLength={500} rows={3} value={form.ghi_chu} onChange={(event) => setForm({ ...form, ghi_chu: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={saving} disabled={isOverBaggageAllowance || (editingId === null && availableTickets.length === 0)} icon={editingId === null ? <Luggage size={16} /> : undefined}>{isEnglish ? 'Save' : 'Lưu'}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
