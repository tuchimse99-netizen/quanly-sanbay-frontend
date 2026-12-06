import { AlertCircle, LayoutGrid, Loader2, Pencil, Plane, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { ImagePlaceholder } from '../components/common/ImagePlaceholder'
import { SearchInput } from '../components/common/SearchInput'
import { Modal } from '../components/common/Modal'
import { SeatMap } from '../components/common/SeatMap'
import type { SeatReservation } from '../components/common/SeatMap'
import { EmptyState } from '../components/common/EmptyState'
import axios from 'axios'
import { api } from '../lib/api'
import { airlineLogoSource, findAirline, findAirlineByName } from '../lib/airlineBranding'
import { flightDisplayStatus, flightDisplayStatusLabel, flightStatusLabel } from '../lib/flightStatus'
import { getProfileImage, loadProfileImages } from '../lib/profileImages'
import { airportLabel, airportValue, domesticAirports, normalizeAirportValue } from '../lib/vietnamAirports'
import { effectiveSeatCapacity } from '../lib/seatConfiguration'
import type { Aircraft, AircraftStatus, Airline, Flight, FlightScheduleStatus, FlightStatus, Gate, Runway } from '../types'
import { useAppStore } from '../store/useAppStore'
import { hasRequiredRole, useAuth } from '../auth/AuthProvider'

type FlightDateTimeField = 'gio_khoihanh' | 'gio_hacanh'
type FlightDateTimePart = 'date' | 'hour' | 'minute'
type FlightForm = Omit<Flight, 'id' | 'hang_hang_khong' | 'ma_cong' | 'ma_duong_bang' | 'may_bay_id' | 'trang_thai' | 'gio_khoihanh' | 'gio_hacanh' | 'is_last_minute_discount' | 'discount_percent' | 'original_prices' | 'discounted_prices'> & {
  ma_hang: string
  may_bay_id: string
  ma_cong: string
  ma_duong_bang: string
  trang_thai: FlightScheduleStatus
  gio_khoihanh_ngay: string
  gio_khoihanh_gio: string
  gio_khoihanh_phut: string
  gio_hacanh_ngay: string
  gio_hacanh_gio: string
  gio_hacanh_phut: string
}
type FlightResponse = {
  status: 'success' | 'error'
  data?: Flight[]
  message?: string
}
type MutationResponse = {
  status: 'success' | 'error'
  message?: string
}
type TicketResponse = {
  status: 'success' | 'error'
  data?: SeatReservation[]
  message?: string
}
type GateOptionsResponse = {
  status: 'success' | 'error'
  data?: { gates: Gate[]; runways: Runway[] }
  message?: string
}
type AircraftOptionsResponse = {
  status: 'success' | 'error'
  data?: { aircraft: Aircraft[] }
  message?: string
}
type AirlineResponse = {
  status: 'success' | 'error'
  data?: Airline[]
  message?: string
}
type AssignmentFilter = 'All' | 'Incomplete' | 'Complete'
type FlightStatusFilter = 'All' | FlightStatus | 'Scheduled'
type FlightQuickFilter = 'UpcomingOpen' | 'Delayed' | null

const blankFlight: FlightForm = {
  ma_chuyenbay: '',
  ma_hang: '',
  diem_di: '',
  diem_den: '',
  gio_khoihanh_ngay: '',
  gio_khoihanh_gio: '',
  gio_khoihanh_phut: '',
  gio_hacanh_ngay: '',
  gio_hacanh_gio: '',
  gio_hacanh_phut: '',
  may_bay_id: '',
  ma_cong: '',
  ma_duong_bang: '',
  trang_thai: 'Dung gio',
}
const FLIGHT_HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const FLIGHT_MINUTES = Array.from({ length: 12 }, (_, minute) => String(minute * 5).padStart(2, '0'))

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  if (error instanceof Error) return error.message
  return 'Đã xảy ra lỗi không xác định.'
}

function splitDateTimeInput(value: string): { date: string; hour: string; minute: string } {
  const [date = '', time = ''] = value.replace(' ', 'T').slice(0, 16).split('T')
  return { date, hour: time.slice(0, 2), minute: time.slice(3, 5) }
}

function composeDateTime(date: string, hour: string, minute: string): string {
  return date && hour && minute ? `${date}T${hour}:${minute}` : ''
}

function addTwoHours(value: string): string {
  const dateTime = new Date(`${value}:00Z`)
  if (Number.isNaN(dateTime.getTime())) return ''
  dateTime.setUTCHours(dateTime.getUTCHours() + 2)
  return dateTime.toISOString().slice(0, 16)
}

function toSqlDateTime(value: string): string {
  return `${value.slice(0, 16).replace('T', ' ')}:00`
}

type FlightDateTimePickerProps = {
  label: string
  date: string
  hour: string
  minute: string
  isEnglish: boolean
  onChange: (part: FlightDateTimePart, value: string) => void
}

function FlightDateTimePicker({ label, date, hour, minute, isEnglish, onChange }: FlightDateTimePickerProps) {
  return (
    <fieldset className="block text-sm font-medium">
      <legend>{label}</legend>
      <div className="mt-1 grid grid-cols-3 gap-2">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {isEnglish ? 'Date' : 'Ngày'}
          <input required type="date" value={date} onChange={(event) => onChange('date', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {isEnglish ? 'Hour' : 'Giờ'}
          <select required value={hour} onChange={(event) => onChange('hour', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            <option value="">{isEnglish ? 'Hour' : 'Giờ'}</option>
            {FLIGHT_HOURS.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {isEnglish ? 'Minute' : 'Phút'}
          <select required value={minute} onChange={(event) => onChange('minute', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            <option value="">{isEnglish ? 'Minute' : 'Phút'}</option>
            {minute && !FLIGHT_MINUTES.includes(minute) && (
              <option value={minute}>{isEnglish ? `${minute} (current)` : `${minute} (hiện tại)`}</option>
            )}
            {FLIGHT_MINUTES.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  )
}

function aircraftStatusLabel(status: AircraftStatus, isEnglish: boolean): string {
  const labels: Record<AircraftStatus, { vi: string; en: string }> = {
    'San sang': { vi: 'Sẵn sàng', en: 'Available' },
    'Dang bay': { vi: 'Đang bay', en: 'In flight' },
    'Bao tri': { vi: 'Đang bảo dưỡng', en: 'Under maintenance' },
    'Ngung khai thac': { vi: 'Ngừng khai thác', en: 'Grounded' },
    'Da thanh ly': { vi: 'Đã thanh lý', en: 'Retired' },
  }
  return labels[status][isEnglish ? 'en' : 'vi']
}

export function FlightsPage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const { user } = useAuth()
  const canManageFlights = hasRequiredRole(user?.role, 'Administrator')
  const [flights, setFlights] = useState<Flight[]>([])
  const [gates, setGates] = useState<Gate[]>([])
  const [runways, setRunways] = useState<Runway[]>([])
  const [aircraft, setAircraft] = useState<Aircraft[]>([])
  const [airlines, setAirlines] = useState<Airline[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<FlightStatusFilter>('All')
  const [assignmentFilter, setAssignmentFilter] = useState<AssignmentFilter>('All')
  const [quickFilter, setQuickFilter] = useState<FlightQuickFilter>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<FlightForm>(blankFlight)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [gateLoadError, setGateLoadError] = useState('')
  const [aircraftLoadError, setAircraftLoadError] = useState('')
  const [airlineLoadError, setAirlineLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [seatMapFlight, setSeatMapFlight] = useState<Flight | null>(null)
  const [seatMapReservations, setSeatMapReservations] = useState<SeatReservation[]>([])
  const [isSeatMapLoading, setIsSeatMapLoading] = useState(false)
  const [seatMapError, setSeatMapError] = useState('')

  const loadSeatMap = async (flight: Flight) => {
    setSeatMapFlight(flight)
    setIsSeatMapLoading(true)
    setSeatMapError('')
    try {
      const { data } = await api.get<TicketResponse>('/ticket_api.php', { params: { seat_map: flight.ma_chuyenbay } })
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'API không trả về danh sách vé hợp lệ.')
      }
      setSeatMapReservations(data.data)
    } catch (error) {
      setSeatMapReservations([])
      setSeatMapError(getErrorMessage(error))
    } finally {
      setIsSeatMapLoading(false)
    }
  }

  const loadFlights = async (showLoading = true): Promise<boolean> => {
    if (showLoading) setIsLoading(true)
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
      if (showLoading) setIsLoading(false)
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

  const loadAircraft = async () => {
    setAircraftLoadError('')
    try {
      const { data } = await api.get<AircraftOptionsResponse>('/aircraft_api.php')
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.aircraft)) {
        throw new Error(data.message || 'API không trả về danh sách máy bay hợp lệ.')
      }
      setAircraft(data.data.aircraft)
    } catch (error) {
      setAircraftLoadError(`Không tải được danh sách máy bay: ${getErrorMessage(error)}`)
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
        addToast(`${isEnglish ? 'Unable to read locally saved airline logos' : 'Không thể đọc logo hãng đã lưu trên trình duyệt'}: ${getErrorMessage(error)}`, 'error')
      }
      setAirlines(data.data.map((airline) => ({
        ...airline,
        logo: getProfileImage(localImages, [`id:${airline.id}`, `code:${airline.ma_hang.trim().toUpperCase()}`], airline.logo),
      })))
    } catch (error) {
      setAirlineLoadError(`Không tải được danh sách hãng hàng không: ${getErrorMessage(error)}`)
    }
  }

  useEffect(() => {
    void loadFlights()
    void loadGates()
    void loadAircraft()
    void loadAirlines()
    const refreshTimer = window.setInterval(() => void loadFlights(false), 60_000)
    return () => window.clearInterval(refreshTimer)
  }, [])

  const filteredFlights = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()
    return flights.filter((flight) => {
      const matchesSearch = [
        flight.ma_chuyenbay,
        flight.hang_hang_khong,
        flight.diem_di,
        flight.diem_den,
        flight.ma_dang_ky ?? '',
        flight.dong_may_bay ?? '',
        flight.ma_cong ?? '',
        flight.ma_duong_bang ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch))
      const needsAssignment = !flight.ma_dang_ky || !flight.ma_cong || !flight.ma_duong_bang
      const matchesAssignment = assignmentFilter === 'All'
        || (assignmentFilter === 'Incomplete' ? needsAssignment : !needsAssignment)
      const matchesQuickFilter = quickFilter === null
        || (quickFilter === 'UpcomingOpen'
          ? flight.trang_thai === 'Dung gio' && new Date(flight.gio_khoihanh.replace(' ', 'T')).getTime() > Date.now()
          : flight.trang_thai === 'Hoan')
      return matchesSearch
        && (statusFilter === 'All' || flightDisplayStatus(flight.trang_thai, flight.gio_khoihanh) === statusFilter)
        && matchesAssignment
        && matchesQuickFilter
    })
  }, [assignmentFilter, flights, quickFilter, search, statusFilter])

  const upcomingFlights = useMemo(
    () => flights.filter((flight) => flight.trang_thai !== 'Huy'
      && new Date(flight.gio_khoihanh.replace(' ', 'T')).getTime() > Date.now()),
    [flights],
  )
  const incompleteUpcomingFlights = upcomingFlights.filter(
    (flight) => !flight.ma_dang_ky || !flight.ma_cong || !flight.ma_duong_bang,
  ).length

  const selectedAirline = findAirline(airlines, editing.ma_hang)
  const isKnownAirport = (value: string) => domesticAirports.some((airport) => airportValue(airport) === value)

  const updateDateTimePart = (field: FlightDateTimeField, part: FlightDateTimePart, value: string) => {
    setEditing((current) => {
      const next = { ...current }
      if (field === 'gio_khoihanh') {
        if (part === 'date') next.gio_khoihanh_ngay = value
        if (part === 'hour') next.gio_khoihanh_gio = value
        if (part === 'minute') next.gio_khoihanh_phut = value
      } else {
        if (part === 'date') next.gio_hacanh_ngay = value
        if (part === 'hour') next.gio_hacanh_gio = value
        if (part === 'minute') next.gio_hacanh_phut = value
      }

      const arrivalIsEmpty = !next.gio_hacanh_ngay && !next.gio_hacanh_gio && !next.gio_hacanh_phut
      const departure = composeDateTime(next.gio_khoihanh_ngay, next.gio_khoihanh_gio, next.gio_khoihanh_phut)
      if (field === 'gio_khoihanh' && editingId === null && arrivalIsEmpty && departure) {
        const arrival = splitDateTimeInput(addTwoHours(departure))
        next.gio_hacanh_ngay = arrival.date
        next.gio_hacanh_gio = arrival.hour
        next.gio_hacanh_phut = arrival.minute
      }
      return next
    })
  }

  const openAddModal = () => {
    setEditing({ ...blankFlight })
    setEditingId(null)
    setModalOpen(true)
  }

  const openEditModal = (flight: Flight) => {
    const departure = splitDateTimeInput(flight.gio_khoihanh)
    const arrival = splitDateTimeInput(flight.gio_hacanh)
    setEditing({
      ma_chuyenbay: flight.ma_chuyenbay,
      ma_hang: flight.ma_hang ?? '',
      diem_di: normalizeAirportValue(flight.diem_di),
      diem_den: normalizeAirportValue(flight.diem_den),
      gio_khoihanh_ngay: departure.date,
      gio_khoihanh_gio: departure.hour,
      gio_khoihanh_phut: departure.minute,
      gio_hacanh_ngay: arrival.date,
      gio_hacanh_gio: arrival.hour,
      gio_hacanh_phut: arrival.minute,
      may_bay_id: flight.may_bay_id ? String(flight.may_bay_id) : '',
      ma_cong: flight.ma_cong ?? '',
      ma_duong_bang: flight.ma_duong_bang ?? '',
      trang_thai: flight.trang_thai_lich ?? (flight.trang_thai === 'Hoan' || flight.trang_thai === 'Huy' ? flight.trang_thai : 'Dung gio'),
    })
    setEditingId(flight.id)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const departure = composeDateTime(editing.gio_khoihanh_ngay, editing.gio_khoihanh_gio, editing.gio_khoihanh_phut)
    const arrival = composeDateTime(editing.gio_hacanh_ngay, editing.gio_hacanh_gio, editing.gio_hacanh_phut)
    if (!departure || !arrival) {
      addToast(isEnglish ? 'Select the date, hour, and minute for both times.' : 'Vui lòng chọn đủ ngày, giờ và phút cho cả hai mốc thời gian.', 'error')
      return
    }
    if (new Date(arrival) <= new Date(departure)) {
      addToast(isEnglish ? 'Arrival time must be after departure time.' : 'Giờ hạ cánh phải sau giờ khởi hành.', 'error')
      return
    }
    if (editing.diem_di === editing.diem_den) {
      addToast(isEnglish ? 'Origin and destination must be different airports.' : 'Điểm đi và điểm đến phải là hai sân bay khác nhau.', 'error')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ma_chuyenbay: editing.ma_chuyenbay.trim(),
        ma_hang: editing.ma_hang,
        diem_di: editing.diem_di.trim(),
        diem_den: editing.diem_den.trim(),
        gio_khoihanh: toSqlDateTime(departure),
        gio_hacanh: toSqlDateTime(arrival),
        may_bay_id: editing.may_bay_id ? Number(editing.may_bay_id) : null,
        ma_cong: editing.ma_cong.trim() || null,
        ma_duong_bang: editing.ma_duong_bang.trim() || null,
        trang_thai: editing.trang_thai,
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
    if (deletingId !== null || !window.confirm(isEnglish
      ? 'Delete this flight only if it has no tickets. If tickets are linked, keep their history and change the flight status to Cancelled instead.'
      : 'Chỉ xóa chuyến bay khi không có vé liên kết. Nếu đã có vé, hãy giữ lịch sử và chuyển trạng thái chuyến bay sang Hủy.')) return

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
        description={isEnglish
          ? `${flights.length} flights. In-flight and arrived statuses are estimated from Vietnam local schedule times.`
          : `${flights.length} chuyến bay. Trạng thái đang bay/đã đến được ước tính theo lịch giờ Việt Nam.`}
        actions={
          canManageFlights
            ? <Button icon={<Plus size={17} />} onClick={openAddModal}>{isEnglish ? 'Add flight' : 'Thêm chuyến bay'}</Button>
            : undefined
        }
      />

      {!canManageFlights && (
        <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300">
          {isEnglish ? 'Staff mode: flight schedules are view-only. Only the airport owner can edit or delete flights.' : 'Chế độ nhân viên: chỉ xem lịch chuyến bay. Chỉ chủ sân bay mới có thể sửa hoặc xóa chuyến bay.'}
        </p>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setQuickFilter((current) => current === 'UpcomingOpen' ? null : 'UpcomingOpen')}
          aria-pressed={quickFilter === 'UpcomingOpen'}
          className={`cursor-pointer rounded-xl border px-4 py-3 text-left transition-colors ${
            quickFilter === 'UpcomingOpen'
              ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
              : 'border-slate-200 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800'
          }`}
        >
          <p className="text-xs text-slate-500">{isEnglish ? 'Upcoming scheduled flights' : 'Chuyến bay sắp tới'}</p>
          <p className="mt-1 text-2xl font-bold">{upcomingFlights.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setAssignmentFilter((current) => current === 'Incomplete' ? 'All' : 'Incomplete')}
          aria-pressed={assignmentFilter === 'Incomplete'}
          className={`cursor-pointer rounded-xl border px-4 py-3 text-left transition-colors ${
            assignmentFilter === 'Incomplete'
              ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
              : 'border-slate-200 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800'
          }`}
        >
          <p className="text-xs text-slate-500">{isEnglish ? 'Upcoming flights missing resources' : 'Chuyến thiếu phân công'}</p>
          <p className="mt-1 text-2xl font-bold">{incompleteUpcomingFlights}</p>
        </button>
        <button
          type="button"
          onClick={() => setQuickFilter((current) => current === 'Delayed' ? null : 'Delayed')}
          aria-pressed={quickFilter === 'Delayed'}
          className={`cursor-pointer rounded-xl border px-4 py-3 text-left transition-colors ${
            quickFilter === 'Delayed'
              ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
              : 'border-slate-200 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-800'
          }`}
        >
          <p className="text-xs text-slate-500">{isEnglish ? 'Delayed flights' : 'Chuyến đang hoãn'}</p>
          <p className="mt-1 text-2xl font-bold">{upcomingFlights.filter((flight) => flight.trang_thai === 'Hoan').length}</p>
        </button>
      </div>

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
            onChange={(event) => setStatusFilter(event.target.value as FlightStatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="Scheduled">{isEnglish ? 'Scheduled / On sale' : 'Đã lên lịch / Mở bán'}</option>
            <option value="Dung gio">{flightStatusLabel('Dung gio', isEnglish)}</option>
            <option value="Hoan">{isEnglish ? 'Delayed' : 'Hoãn'}</option>
            <option value="Dang bay">{isEnglish ? 'In flight' : 'Đang bay'}</option>
            <option value="Da den">{isEnglish ? 'Arrived' : 'Đã đến nơi'}</option>
            <option value="Huy">{isEnglish ? 'Cancelled' : 'Hủy'}</option>
          </select>
          <select
            value={assignmentFilter}
            onChange={(event) => setAssignmentFilter(event.target.value as AssignmentFilter)}
            aria-label={isEnglish ? 'Filter by resource assignment' : 'Lọc theo phân công tài nguyên'}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">{isEnglish ? 'All assignments' : 'Tất cả phân công'}</option>
            <option value="Incomplete">{isEnglish ? 'Missing aircraft, gate, or runway' : 'Thiếu máy bay, cổng hoặc đường băng'}</option>
            <option value="Complete">{isEnglish ? 'All resources assigned' : 'Đã đủ tài nguyên'}</option>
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
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Flight number' : 'Mã chuyến bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Airline' : 'Hãng hàng không'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Aircraft' : 'Máy bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Seats' : 'Chỗ ngồi'}</th>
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
                {filteredFlights.map((flight) => {
                  const airline = findAirline(airlines, flight.ma_hang, flight.hang_hang_khong)
                  return (
                  <tr key={flight.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-5 py-3 font-medium">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                          <Plane size={16} />
                        </div>
                        <span>{flight.ma_chuyenbay}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <ImagePlaceholder
                          src={airline ? airlineLogoSource(airline) : null}
                          label={flight.hang_hang_khong}
                          className="h-8 w-20 rounded-md border-slate-200 bg-white dark:bg-white"
                        />
                        <span className="font-semibold">{flight.hang_hang_khong}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {flight.ma_dang_ky
                        ? <span title={flight.dong_may_bay ?? undefined} className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{flight.ma_dang_ky}</span>
                        : <span className="text-xs text-slate-500">{isEnglish ? 'Unassigned' : 'Chưa phân máy bay'}</span>}
                    </td>
                    <td className="px-5 py-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<LayoutGrid size={15} />}
                        onClick={() => void loadSeatMap(flight)}
                        aria-label={`${isEnglish ? 'View seat map for flight' : 'Xem sơ đồ ghế chuyến'} ${flight.ma_chuyenbay}`}
                      >
                        {`${effectiveSeatCapacity(flight.so_ghe_may_bay)} ${isEnglish ? 'seats max' : 'chỗ tối đa'}`}
                      </Button>
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{flight.diem_di} → {flight.diem_den}</td>
                    <td className="px-5 py-3 text-xs">{flight.gio_khoihanh.replace('T', ' ')}</td>
                    <td className="px-5 py-3 text-xs">{flight.gio_hacanh.replace('T', ' ')}</td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{flight.ma_cong || 'N/A'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{flight.ma_duong_bang || (isEnglish ? 'Unassigned' : 'Chưa gán')}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                        flight.trang_thai === 'Dung gio' ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400' :
                        flight.trang_thai === 'Hoan' ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' :
                        flight.trang_thai === 'Huy' ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' :
                        flight.trang_thai === 'Da den' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' :
                        'bg-sky-50 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400'
                      }`}>
                        {flightDisplayStatusLabel(flight.trang_thai, flight.gio_khoihanh, isEnglish)}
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
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={seatMapFlight !== null}
        onClose={() => setSeatMapFlight(null)}
        title={seatMapFlight
          ? `${isEnglish ? 'Seat map' : 'Sơ đồ chỗ ngồi'} · ${seatMapFlight.ma_chuyenbay}`
          : (isEnglish ? 'Seat map' : 'Sơ đồ chỗ ngồi')}
        description={seatMapFlight
          ? `${seatMapFlight.hang_hang_khong} · ${seatMapFlight.diem_di} → ${seatMapFlight.diem_den} · ${seatMapFlight.ma_dang_ky ?? (isEnglish ? 'Aircraft not assigned' : 'Chưa gán máy bay')}`
          : undefined}
        maxWidth="max-w-5xl"
      >
        {seatMapFlight && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
              <div>
                <p className="font-semibold">{seatMapFlight.ma_chuyenbay} · {seatMapFlight.diem_di} → {seatMapFlight.diem_den}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {`${seatMapFlight.dong_may_bay ?? (isEnglish ? 'Capacity' : 'Sức chứa')} · ${effectiveSeatCapacity(seatMapFlight.so_ghe_may_bay)} ${isEnglish ? 'seats max' : 'chỗ tối đa'}`}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<RefreshCw size={14} />}
                loading={isSeatMapLoading}
                onClick={() => void loadSeatMap(seatMapFlight)}
              >
                {isEnglish ? 'Refresh seats' : 'Tải lại ghế'}
              </Button>
            </div>
            {seatMapError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                {isEnglish ? 'Could not load seat reservations:' : 'Không tải được thông tin đặt chỗ:'} {seatMapError}
              </div>
            )}
            {isSeatMapLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500" role="status">
                <Loader2 size={18} className="animate-spin" />{isEnglish ? 'Loading seat map...' : 'Đang tải sơ đồ ghế...'}
              </div>
            ) : seatMapError ? null : (
              <SeatMap
                capacity={effectiveSeatCapacity(seatMapFlight.so_ghe_may_bay)}
                reservations={seatMapReservations}
                isEnglish={isEnglish}
              />
            )}
          </div>
        )}
      </Modal>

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
              <select
                required
                value={editing.ma_hang}
                onChange={(event) => {
                  const ma_hang = event.target.value
                  const selectedAircraft = aircraft.find((item) => String(item.id) === editing.may_bay_id)
                  const selectedAirline = findAirline(airlines, ma_hang)
                  const aircraftAirline = selectedAircraft ? findAirlineByName(airlines, selectedAircraft.hang_hang_khong) : undefined
                  setEditing({
                    ...editing,
                    ma_hang,
                    ...(selectedAircraft && selectedAirline?.ma_hang !== aircraftAirline?.ma_hang ? { may_bay_id: '' } : {}),
                  })
                }}
                disabled={airlines.length === 0}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">{isEnglish ? 'Select an airline' : 'Chọn hãng hàng không'}</option>
                {airlines.map((airline) => <option key={airline.id} value={airline.ma_hang}>{airline.ma_hang} · {airline.ten_hang}</option>)}
              </select>
              {selectedAirline && (
                <span className="mt-2 inline-flex items-center gap-2 text-xs text-slate-500">
                  <ImagePlaceholder src={airlineLogoSource(selectedAirline)} label={selectedAirline.ten_hang} className="h-8 w-20 rounded-md border-slate-200 bg-white dark:bg-white" />
                  {selectedAirline.ten_hang}
                </span>
              )}
              {airlineLoadError && <span className="mt-1 block text-xs text-rose-600">{airlineLoadError}</span>}
              {!airlineLoadError && airlines.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'Add an airline in the Airlines section before creating a flight.' : 'Hãy thêm hãng trong mục Hãng hàng không trước khi lập chuyến bay.'}</span>}
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {isEnglish ? 'Origin' : 'Điểm đi'}
              <select required value={editing.diem_di} onChange={(event) => setEditing({ ...editing, diem_di: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="">{isEnglish ? 'Select a domestic airport' : 'Chọn sân bay nội địa'}</option>
                {editing.diem_di && !isKnownAirport(editing.diem_di) && (
                  <option value={editing.diem_di}>{isEnglish ? `Keep existing route value: ${editing.diem_di}` : `Giữ địa điểm tuyến cũ: ${editing.diem_di}`}</option>
                )}
                {domesticAirports.map((airport) => <option key={airport.code} value={airportValue(airport)} disabled={airportValue(airport) === editing.diem_den}>{airportLabel(airport, isEnglish)}</option>)}
              </select>
              <span className="mt-1 block text-xs text-slate-500">{isEnglish ? 'Select an airport by name and IATA code.' : 'Chọn sân bay theo tên và mã IATA.'}</span>
            </label>
            <label className="block text-sm font-medium">
              {isEnglish ? 'Destination' : 'Điểm đến'}
              <select required value={editing.diem_den} onChange={(event) => setEditing({ ...editing, diem_den: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="">{isEnglish ? 'Select a domestic airport' : 'Chọn sân bay nội địa'}</option>
                {editing.diem_den && !isKnownAirport(editing.diem_den) && (
                  <option value={editing.diem_den}>{isEnglish ? `Keep existing route value: ${editing.diem_den}` : `Giữ địa điểm tuyến cũ: ${editing.diem_den}`}</option>
                )}
                {domesticAirports.map((airport) => <option key={airport.code} value={airportValue(airport)} disabled={airportValue(airport) === editing.diem_di}>{airportLabel(airport, isEnglish)}</option>)}
              </select>
              <span className="mt-1 block text-xs text-slate-500">{isEnglish ? 'Select an airport by name and IATA code.' : 'Chọn sân bay theo tên và mã IATA.'}</span>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FlightDateTimePicker
              label={isEnglish ? 'Departure time' : 'Giờ khởi hành'}
              date={editing.gio_khoihanh_ngay}
              hour={editing.gio_khoihanh_gio}
              minute={editing.gio_khoihanh_phut}
              isEnglish={isEnglish}
              onChange={(part, value) => updateDateTimePart('gio_khoihanh', part, value)}
            />
            <FlightDateTimePicker
              label={isEnglish ? 'Arrival time' : 'Giờ hạ cánh'}
              date={editing.gio_hacanh_ngay}
              hour={editing.gio_hacanh_gio}
              minute={editing.gio_hacanh_phut}
              isEnglish={isEnglish}
              onChange={(part, value) => updateDateTimePart('gio_hacanh', part, value)}
            />
          </div>
          <label className="block text-sm font-medium">
            {isEnglish ? 'Assigned aircraft' : 'Máy bay thực hiện'}
            <select value={editing.may_bay_id} onChange={(event) => setEditing({ ...editing, may_bay_id: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="">{isEnglish ? 'No aircraft assigned' : 'Chưa phân máy bay'}</option>
              {aircraft.filter((item) => (
                (item.trang_thai === 'San sang' || String(item.id) === editing.may_bay_id)
                && (
                  findAirlineByName(airlines, item.hang_hang_khong)?.ma_hang === editing.ma_hang
                  || String(item.id) === editing.may_bay_id
                )
              )).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.ma_dang_ky} — {item.hang_san_xuat} {item.dong_may_bay} ({aircraftStatusLabel(item.trang_thai, isEnglish)})
                </option>
              ))}
            </select>
            {aircraftLoadError && <span role="alert" className="mt-1 block text-xs text-rose-600">{aircraftLoadError}</span>}
            {!aircraftLoadError && aircraft.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No aircraft registered yet. Add aircraft in the Aircraft page.' : 'Chưa có máy bay. Hãy thêm trong mục Máy bay.'}</span>}
            {!aircraftLoadError && editing.ma_hang && aircraft.length > 0 && !aircraft.some((item) => findAirlineByName(airlines, item.hang_hang_khong)?.ma_hang === editing.ma_hang && item.trang_thai === 'San sang') && (
              <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No available aircraft is linked to this airline yet.' : 'Chưa có máy bay sẵn sàng được liên kết với hãng này.'}</span>
            )}
            <span className="mt-1 block text-xs text-slate-500">
              {isEnglish
              ? 'Only available aircraft without overlapping flights can be assigned.'
              : 'Chỉ phân công máy bay sẵn sàng và không bị trùng lịch chuyến.'}
            </span>
          </label>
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
              <select value={editing.trang_thai} onChange={(event) => setEditing({ ...editing, trang_thai: event.target.value as FlightScheduleStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="Dung gio">{flightStatusLabel('Dung gio', isEnglish)}</option>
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
