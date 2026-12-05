import { AlertCircle, Check, Loader2, Pencil, Plus, RefreshCw, Search, Ticket as TicketIcon, Trash2, X } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { Modal } from '../components/common/Modal'
import { PageHeader } from '../components/common/PageHeader'
import { SeatMap } from '../components/common/SeatMap'
import { api } from '../lib/api'
import { effectiveSeatCapacity, getSeatClass, hasLastMinuteDiscount, isFlightBookingOpen, SEAT_CLASS_PRICES } from '../lib/seatConfiguration'
import { useAppStore } from '../store/useAppStore'
import type { Flight, Passenger, Ticket, TicketClass, TicketStatus } from '../types'

type TicketForm = {
  ma_chuyenbay: string
  ma_hk: string
  hang_ve: TicketClass
  so_ghe: string
  gia_ve: string
}
type NewPassengerForm = {
  ho_ten: string
  cccd_passport: string
  quoc_tich: string
  so_dien_thoai: string
  email: string
}
type PaymentMethod = 'Tien mat' | 'Chuyen khoan QR'
type TicketResponse = { status: 'success' | 'error'; data?: Ticket[]; message?: string }
type OptionsResponse<T> = { status: 'success' | 'error'; data?: T[]; message?: string }
type MutationResponse = { status: 'success' | 'error'; message?: string }
type StatusFilter = 'All' | TicketStatus
type PaymentStatusFilter = 'All' | 'confirmed' | 'pending' | 'none'
type BookingRequest = {
  id: number
  ma_yeu_cau: string
  ma_nhom_yeu_cau: string
  ma_chuyenbay: string
  ho_ten: string
  cccd_passport: string
  quoc_tich: string
  so_dien_thoai: string | null
  email: string | null
  hang_ve: TicketClass
  gia_ve: number
  ghe_uu_tien: string | null
  ngay_sinh: string | null
  gioi_tinh: 'Nam' | 'Nu' | 'Khac' | null
  loai_giay_to: 'CCCD' | 'Passport' | null
  phuong_thuc_thanh_toan: PaymentMethod
  trang_thai_thanh_toan: 'Chua thanh toan' | 'Cho xac nhan' | 'Da thanh toan'
  nguon_xac_nhan_thanh_toan: 'Nhan vien' | 'Mo phong' | null
  noi_dung_chuyen_khoan: string | null
  trang_thai: 'Cho xac nhan' | 'Da xac nhan' | 'Tu choi'
  ve_maybay_id: number | null
  ngay_tao: string
  diem_di: string | null
  diem_den: string | null
  gio_khoihanh: string | null
}
type BookingRequestGroup = {
  code: string
  ma_chuyenbay: string
  phuong_thuc_thanh_toan: PaymentMethod
  trang_thai_thanh_toan: BookingRequest['trang_thai_thanh_toan']
  nguon_xac_nhan_thanh_toan: BookingRequest['nguon_xac_nhan_thanh_toan']
  passengers: BookingRequest[]
}

const blankTicket: TicketForm = { ma_chuyenbay: '', ma_hk: '', hang_ve: 'Pho thong', so_ghe: '', gia_ve: '' }
const blankPassenger: NewPassengerForm = { ho_ten: '', cccd_passport: '', quoc_tich: 'Việt Nam', so_dien_thoai: '', email: '' }

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function statusLabel(status: TicketStatus, isEnglish: boolean): string {
  if (status === 'Da dat') return isEnglish ? 'Booked' : 'Đã đặt'
  if (status === 'Da check-in') return isEnglish ? 'Checked in' : 'Đã check-in'
  return isEnglish ? 'Cancelled' : 'Đã hủy'
}

function paymentLabel(method: Ticket['phuong_thuc_thanh_toan'], isEnglish: boolean): string {
  if (method === 'Tien mat') return isEnglish ? 'Cash' : 'Tiền mặt'
  if (method === 'Chuyen khoan QR' || method === 'QR mo phong') return isEnglish ? 'QR transfer' : 'Chuyển khoản QR'
  return isEnglish ? 'Not recorded' : 'Chưa ghi nhận'
}

function paymentStatusLabel(ticket: Ticket, isEnglish: boolean): string {
  if (ticket.trang_thai_thanh_toan === 'Da thanh toan') {
    if (ticket.nguon_xac_nhan_thanh_toan === 'Mo phong') {
      return isEnglish ? 'Not confirmed by the bank' : 'Chưa được ngân hàng xác nhận'
    }
    return isEnglish ? 'Received by staff' : 'Nhân viên đã xác nhận nhận tiền'
  }
  if (ticket.trang_thai_thanh_toan === 'Cho xac nhan') {
    return isEnglish ? 'Transfer awaiting staff verification' : 'Chờ nhân viên đối chiếu chuyển khoản'
  }
  return isEnglish ? 'No payment recorded' : 'Chưa ghi nhận thanh toán'
}

function getPaymentStatusFilterValue(ticket: Ticket): Exclude<PaymentStatusFilter, 'All'> {
  if (
    ticket.trang_thai_thanh_toan === 'Da thanh toan'
    && ticket.nguon_xac_nhan_thanh_toan !== 'Mo phong'
  ) return 'confirmed'
  if (
    ticket.trang_thai_thanh_toan === 'Cho xac nhan'
    || ticket.nguon_xac_nhan_thanh_toan === 'Mo phong'
  ) return 'pending'
  return 'none'
}

function ticketClassLabel(ticketClass: TicketClass, isEnglish: boolean): string {
  const labels: Record<TicketClass, { vi: string; en: string }> = {
    'Pho thong': { vi: 'Phổ thông', en: 'Economy' },
    'Pho thong dac biet': { vi: 'Phổ thông đặc biệt', en: 'Premium economy' },
    'Thuong gia': { vi: 'Thương gia', en: 'Business' },
  }
  return labels[ticketClass][isEnglish ? 'en' : 'vi']
}

function formatDate(value: string | null, isEnglish: boolean): string {
  if (!value) return isEnglish ? 'Not updated' : 'Chưa cập nhật'
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(isEnglish ? 'en-US' : 'vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

function formatPrice(value: number, isEnglish: boolean): string {
  return new Intl.NumberFormat(isEnglish ? 'en-US' : 'vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}

function fareForFlight(flight: Flight | undefined, ticketClass: TicketClass): number {
  const originalPrice = flight?.original_prices?.[ticketClass] ?? SEAT_CLASS_PRICES[ticketClass]
  return hasLastMinuteDiscount(flight)
    ? flight?.discounted_prices?.[ticketClass] ?? Math.round(originalPrice * 0.8)
    : originalPrice
}

function isUpcoming(value: string): boolean {
  return new Date(value.replace(' ', 'T')).getTime() > Date.now()
}

export function TicketsPage() {
  const addToast = useAppStore((state) => state.addToast)
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [flights, setFlights] = useState<Flight[]>([])
  const [clockNow, setClockNow] = useState(Date.now())
  const [passengers, setPassengers] = useState<Passenger[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [flightFilter, setFlightFilter] = useState('All')
  const [classFilter, setClassFilter] = useState<'All' | TicketClass>('All')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatusFilter>('All')
  const [bookingDateFilter, setBookingDateFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<TicketForm>(blankTicket)
  const [passengerMode, setPassengerMode] = useState<'existing' | 'new'>('existing')
  const [newPassenger, setNewPassenger] = useState<NewPassengerForm>({ ...blankPassenger })
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tien mat')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [checkingInTicket, setCheckingInTicket] = useState<Ticket | null>(null)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>([])
  const [bookingRequestError, setBookingRequestError] = useState('')
  const [reviewingGroup, setReviewingGroup] = useState<BookingRequestGroup | null>(null)
  const [approvalSeats, setApprovalSeats] = useState<Record<number, string>>({})
  const [selectedApprovalPassengerId, setSelectedApprovalPassengerId] = useState<number | null>(null)
  const [isReviewingRequest, setIsReviewingRequest] = useState(false)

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

  const loadBookingRequests = async () => {
    setBookingRequestError('')
    try {
      const { data } = await api.get<OptionsResponse<BookingRequest>>('/public_booking_api.php?manage=1')
      if (data.status !== 'success' || !Array.isArray(data.data)) {
        throw new Error(data.message || 'Không tải được yêu cầu đặt vé.')
      }
      setBookingRequests(data.data)
    } catch (error) {
      setBookingRequestError(getErrorMessage(error))
    }
  }

  useEffect(() => {
    void loadData()
    void loadBookingRequests()
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return tickets.filter((ticket) => {
      const matchesSearch = [
        ticket.ma_ve,
        ticket.ma_dat_cho,
        ticket.ma_chuyenbay,
        ticket.ho_ten,
        ticket.so_ghe,
      ].some((value) => value.toLocaleLowerCase().includes(query))
      const matchesBookingDate = !bookingDateFilter || ticket.ngay_dat?.slice(0, 10) === bookingDateFilter
      return matchesSearch
        && (statusFilter === 'All' || ticket.trang_thai === statusFilter)
        && (flightFilter === 'All' || ticket.ma_chuyenbay === flightFilter)
        && (classFilter === 'All' || ticket.hang_ve === classFilter)
        && (paymentStatusFilter === 'All' || getPaymentStatusFilterValue(ticket) === paymentStatusFilter)
        && matchesBookingDate
    })
  }, [tickets, search, statusFilter, flightFilter, classFilter, paymentStatusFilter, bookingDateFilter])

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('All')
    setFlightFilter('All')
    setClassFilter('All')
    setPaymentStatusFilter('All')
    setBookingDateFilter('')
  }

  const selectedFlight = flights.find((flight) => flight.ma_chuyenbay === editing.ma_chuyenbay)
  const seatCapacity = selectedFlight ? effectiveSeatCapacity(selectedFlight.so_ghe_may_bay) : null
  const seatReservations = useMemo(
    () => tickets.filter((ticket) => ticket.ma_chuyenbay === editing.ma_chuyenbay),
    [tickets, editing.ma_chuyenbay],
  )

  const openCreate = () => {
    setEditing({ ...blankTicket })
    setEditingId(null)
    setPassengerMode('existing')
    setNewPassenger({ ...blankPassenger })
    setPaymentMethod('Tien mat')
    setModalOpen(true)
  }

  const openEdit = (ticket: Ticket) => {
    const ticketFlight = flights.find((flight) => flight.ma_chuyenbay === ticket.ma_chuyenbay)
    const seatClass = getSeatClass(ticket.so_ghe, effectiveSeatCapacity(ticketFlight?.so_ghe_may_bay))
    const isPaid = ticket.phuong_thuc_thanh_toan !== null
    setEditing({
      ma_chuyenbay: ticket.ma_chuyenbay,
      ma_hk: ticket.ma_hk,
      hang_ve: isPaid ? ticket.hang_ve : seatClass ?? ticket.hang_ve,
      so_ghe: ticket.so_ghe,
      gia_ve: String(isPaid || !seatClass ? ticket.gia_ve : SEAT_CLASS_PRICES[seatClass]),
    })
    setEditingId(ticket.id)
    setPassengerMode('existing')
    setModalOpen(true)
  }

  const saveTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    if (editingId === null && !isFlightBookingOpen(selectedFlight)) {
      addToast(isEnglish
        ? 'This flight is no longer available for ticket sales.'
        : 'Chuyến bay chỉ còn 30 phút hoặc ít hơn trước giờ khởi hành, không thể bán vé.', 'error')
      return
    }
    setIsSaving(true)
    try {
      const payload = {
        action: editingId === null ? 'create' : 'update',
        ...(editingId === null ? {} : { id: editingId }),
        ...editing,
        ...(editingId === null ? {
          ...(passengerMode === 'new' ? { ma_hk: undefined, new_passenger: newPassenger } : {}),
          payment_method: paymentMethod,
          payment_confirmed: true,
        } : {}),
        so_ghe: editing.so_ghe.trim().toUpperCase(),
        gia_ve: Number(editing.gia_ve),
      }
      const { data } = await api.post<MutationResponse>('/ticket_api.php', payload)
      if (data.status !== 'success') throw new Error(data.message || 'Không thể lưu vé.')
      setModalOpen(false)
      addToast(data.message || (editingId === null ? (isEnglish ? 'Ticket created.' : 'Đã tạo vé.') : (isEnglish ? 'Ticket updated.' : 'Đã cập nhật vé.')))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to save ticket' : 'Không thể lưu vé'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const openCheckIn = (ticket: Ticket) => {
    setCheckingInTicket(ticket)
  }

  const submitCheckIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!checkingInTicket || isCheckingIn || busyId !== null) return
    setIsCheckingIn(true)
    try {
      const { data } = await api.post<MutationResponse>('/ticket_api.php', {
        action: 'check_in',
        id: checkingInTicket.id,
        payment_method: checkingInTicket.phuong_thuc_thanh_toan === 'Tien mat'
          ? 'Tien mat'
          : 'Chuyen khoan QR',
        payment_confirmed: true,
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể hoàn tất check-in.')
      setCheckingInTicket(null)
      addToast(data.message || (isEnglish ? 'Payment recorded and check-in completed.' : 'Đã ghi nhận thanh toán và hoàn tất check-in.'))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to complete check-in' : 'Không thể hoàn tất check-in'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsCheckingIn(false)
    }
  }

  const performAction = async (ticket: Ticket, action: 'cancel' | 'delete') => {
    if (busyId !== null) return
    const message = action === 'cancel'
      ? (isEnglish ? `Are you sure you want to cancel ticket ${ticket.ma_ve}?` : `Bạn có chắc muốn hủy vé ${ticket.ma_ve}?`)
      : (isEnglish ? `Are you sure you want to delete ticket ${ticket.ma_ve}?` : `Bạn có chắc muốn xóa vé ${ticket.ma_ve}?`)
    if (!window.confirm(message)) return

    setBusyId(ticket.id)
    try {
      const { data } = await api.post<MutationResponse>('/ticket_api.php', { action, id: ticket.id })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xử lý vé.')
      addToast(data.message || (isEnglish ? 'Ticket updated.' : 'Đã cập nhật vé.'))
      await loadData()
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to process ticket' : 'Không thể xử lý vé'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const openRequestApproval = (group: BookingRequestGroup) => {
    setReviewingGroup(group)
    setApprovalSeats(Object.fromEntries(group.passengers.map((passenger) => [
      passenger.id,
      passenger.ghe_uu_tien ?? '',
    ])))
    setSelectedApprovalPassengerId(group.passengers[0]?.id ?? null)
  }

  const reviewBookingRequest = async (action: 'approve' | 'reject', group: BookingRequestGroup) => {
    if (isReviewingRequest) return
    const isSinglePassenger = group.passengers.length === 1
    if (action === 'reject' && !window.confirm(isEnglish
      ? `${isSinglePassenger ? 'Reject booking request' : `Reject booking request ${group.passengers.length}-passenger group`} ${group.code}?${group.phuong_thuc_thanh_toan === 'Chuyen khoan QR' ? ' If funds arrived, arrange a refund separately.' : ''}`
      : `${isSinglePassenger ? 'Từ chối yêu cầu đặt vé' : `Từ chối yêu cầu nhóm ${group.passengers.length} hành khách`} ${group.code}?${group.phuong_thuc_thanh_toan === 'Chuyen khoan QR' ? ' Nếu tiền đã vào tài khoản, cần xử lý hoàn tiền riêng.' : ''}`)) return

    setIsReviewingRequest(true)
    try {
      const { data } = await api.post<MutationResponse>('/public_booking_api.php?manage=1', {
        action,
        group_code: group.code,
        ...(action === 'approve' ? {
          seats: group.passengers.map((passenger) => ({
            id: passenger.id,
            so_ghe: (approvalSeats[passenger.id] ?? '').trim().toUpperCase(),
          })),
        } : {}),
      })
      if (data.status !== 'success') throw new Error(data.message || 'Không thể xử lý yêu cầu đặt vé.')
      setReviewingGroup(null)
      addToast(data.message || (action === 'approve'
        ? (isEnglish ? 'Booking request approved.' : 'Đã xác nhận yêu cầu đặt vé.')
        : (isEnglish ? 'Booking request rejected.' : 'Đã từ chối yêu cầu đặt vé.')))
      await Promise.all([loadBookingRequests(), ...(action === 'approve' ? [loadData()] : [])])
    } catch (error) {
      addToast(`${isEnglish ? 'Unable to process booking request' : 'Không thể xử lý yêu cầu'}: ${getErrorMessage(error)}`, 'error')
    } finally {
      setIsReviewingRequest(false)
    }
  }

  const pendingRequests = bookingRequests.filter((request) => request.trang_thai === 'Cho xac nhan')
  const pendingBookingRequests = useMemo(() => {
    const groups = new Map<string, BookingRequestGroup>()
    for (const request of pendingRequests) {
      const code = request.ma_nhom_yeu_cau || request.ma_yeu_cau
      const group = groups.get(code) ?? {
        code,
        ma_chuyenbay: request.ma_chuyenbay,
        phuong_thuc_thanh_toan: request.phuong_thuc_thanh_toan,
        trang_thai_thanh_toan: request.trang_thai_thanh_toan,
        nguon_xac_nhan_thanh_toan: request.nguon_xac_nhan_thanh_toan,
        passengers: [],
      }
      group.passengers.push(request)
      groups.set(code, group)
    }
    return [...groups.values()]
  }, [bookingRequests])
  const approvalFlight = reviewingGroup
    ? flights.find((flight) => flight.ma_chuyenbay === reviewingGroup.ma_chuyenbay)
    : undefined
  const approvalCapacity = effectiveSeatCapacity(approvalFlight?.so_ghe_may_bay)
  const approvalPassenger = reviewingGroup?.passengers.find(
    (passenger) => passenger.id === selectedApprovalPassengerId,
  )
  const approvalSeat = selectedApprovalPassengerId === null
    ? ''
    : approvalSeats[selectedApprovalPassengerId] ?? ''
  const approvalReservations = [
    ...tickets.filter((ticket) => ticket.ma_chuyenbay === reviewingGroup?.ma_chuyenbay),
    ...(reviewingGroup?.passengers
      .filter((passenger) => passenger.id !== selectedApprovalPassengerId)
      .map((passenger) => approvalSeats[passenger.id])
      .filter((seat): seat is string => Boolean(seat))
      .map((so_ghe) => ({ so_ghe, trang_thai: 'Dang giu cho' as const })) ?? []),
  ]
  const allGroupSeatsSelected = reviewingGroup?.passengers.every(
    (passenger) => Boolean(approvalSeats[passenger.id]),
  ) ?? false
  const lockedTicketClass = editingId !== null
    && tickets.find((ticket) => ticket.id === editingId)?.phuong_thuc_thanh_toan !== null
    ? tickets.find((ticket) => ticket.id === editingId)?.hang_ve
    : undefined

  const activePassengers = passengers.filter((passenger) => passenger.trang_thai === 'Active')
  const eligiblePassengers = [...activePassengers]
  if (editing.ma_hk && !eligiblePassengers.some((passenger) => passenger.ma_hk === editing.ma_hk)) {
    const current = passengers.find((passenger) => passenger.ma_hk === editing.ma_hk)
    if (current) eligiblePassengers.push(current)
  }
  const availableFlights = flights.filter((flight) => isFlightBookingOpen(flight, clockNow))
  const eligibleFlights = [...availableFlights]
  if (editingId !== null && editing.ma_chuyenbay && !eligibleFlights.some((flight) => flight.ma_chuyenbay === editing.ma_chuyenbay)) {
    const current = flights.find((flight) => flight.ma_chuyenbay === editing.ma_chuyenbay)
    if (current) eligibleFlights.push(current)
  }

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Tickets & Check-in' : 'Vé & Check-in'}
        description={isEnglish ? `Manage ${tickets.length} tickets, booking references, seats, and check-in.` : `Quản lý ${tickets.length} vé, mã đặt chỗ, ghế ngồi và thủ tục check-in.`}
        actions={<Button icon={<Plus size={17} />} onClick={openCreate}>{isEnglish ? 'Sell ticket' : 'Bán vé trực tiếp'}</Button>}
      />

      <section className="mb-5 overflow-hidden rounded-2xl border border-[#d8754e]/20 bg-white shadow-soft dark:border-[#d8754e]/20 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div>
            <h2 className="font-semibold">{isEnglish ? 'Online booking requests' : 'Yêu cầu đặt vé trực tuyến'}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {isEnglish
                ? `${pendingBookingRequests.length} booking requests awaiting confirmation. Transfer payments are verified at airport check-in.`
                : `${pendingBookingRequests.length} yêu cầu đặt vé đang chờ. Khoản chuyển khoản được đối chiếu tại quầy check-in sân bay.`}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => void loadBookingRequests()}>
            {isEnglish ? 'Refresh requests' : 'Tải yêu cầu'}
          </Button>
        </div>
        {bookingRequestError ? (
          <p role="alert" className="p-4 text-sm text-rose-600 dark:text-rose-300">
            {isEnglish ? 'Unable to load online booking requests' : 'Không tải được yêu cầu đặt vé'}: {bookingRequestError}
            <span className="mt-1 block text-xs text-slate-500">{isEnglish ? 'Check that booking-request, group-booking, QR-payment, and 20261206_last_minute_fare_quote migrations have been applied.' : 'Kiểm tra đã chạy migration yêu cầu đặt vé, đặt nhóm, xác nhận thanh toán QR và giá ưu đãi giờ chót chưa.'}</span>
          </p>
        ) : pendingBookingRequests.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">{isEnglish ? 'No booking requests awaiting confirmation.' : 'Hiện không có yêu cầu nào chờ xác nhận.'}</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingBookingRequests.map((group) => (
              <article key={group.code} className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#a95034] dark:text-[#e79070]">{group.code}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold dark:bg-white/[0.07]">{group.ma_chuyenbay}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold dark:bg-white/[0.07]">
                      {group.passengers.length === 1
                        ? (isEnglish ? 'Individual (1 passenger)' : 'Khách lẻ (1 hành khách)')
                        : (isEnglish ? `Group booking (${group.passengers.length} passengers)` : `Đặt nhóm (${group.passengers.length} hành khách)`)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {isEnglish ? 'Payment' : 'Thanh toán'}: {paymentLabel(group.phuong_thuc_thanh_toan, isEnglish)}
                    {group.nguon_xac_nhan_thanh_toan === 'Mo phong'
                      ? (isEnglish ? ' · not confirmed by the bank' : ' · ngân hàng chưa xác nhận')
                      : group.trang_thai_thanh_toan === 'Da thanh toan'
                        ? (isEnglish ? ' · received' : ' · đã nhận tiền')
                        : group.trang_thai_thanh_toan === 'Cho xac nhan'
                          ? (isEnglish ? ' · awaiting staff transfer verification' : ' · chờ nhân viên đối chiếu chuyển khoản')
                          : (isEnglish ? ' · payable at airport check-in' : ' · thanh toán tại quầy check-in sân bay')}
                  </p>
                  {group.passengers.some((passenger) => passenger.gia_ve < SEAT_CLASS_PRICES[passenger.hang_ve]) && (
                    <p className="mt-1 text-xs font-semibold text-orange-700 dark:text-orange-300">
                      {isEnglish ? 'Last-minute offer -20% applied.' : 'Đã áp dụng ưu đãi giờ chót -20%.'}
                    </p>
                  )}
                  <p className="mt-1 text-sm font-semibold">
                    {isEnglish ? 'Final total: ' : 'Tổng tiền cuối cùng: '}
                    {formatPrice(group.passengers.reduce((total, passenger) => total + Number(passenger.gia_ve), 0), isEnglish)}
                  </p>
                  {group.passengers[0]?.noi_dung_chuyen_khoan && (
                    <p className="mt-1 text-xs text-slate-500">
                      {isEnglish ? 'Transfer note' : 'Nội dung chuyển khoản'}: <span className="font-mono">{group.passengers[0].noi_dung_chuyen_khoan}</span>
                    </p>
                  )}
                  <div className="mt-2 space-y-1">
                    {group.passengers.map((passenger) => (
                      <p key={passenger.id} className="text-sm">
                        <span className="font-semibold">{passenger.ho_ten}</span>
                        <span className="text-xs text-slate-500"> · {passenger.cccd_passport} · {ticketClassLabel(passenger.hang_ve, isEnglish)} · {isEnglish ? 'Preferred' : 'Ưu tiên'} {passenger.ghe_uu_tien ?? '—'}</span>
                      </p>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {[...new Set(group.passengers.flatMap((passenger) => [passenger.so_dien_thoai, passenger.email]).filter(Boolean))]
                      .join(' · ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {group.passengers[0]?.diem_di} → {group.passengers[0]?.diem_den}
                    {group.passengers[0]?.gio_khoihanh ? ` · ${formatDate(group.passengers[0].gio_khoihanh, isEnglish)}` : ''}
                    {group.passengers[0]?.ngay_tao ? ` · ${formatDate(group.passengers[0].ngay_tao, isEnglish)}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button type="button" size="sm" icon={<Check size={15} />} onClick={() => openRequestApproval(group)}>
                    {group.passengers.length === 1
                      ? (isEnglish ? 'Confirm, issue ticket' : 'Xác nhận, tạo vé')
                      : (isEnglish ? 'Confirm group & issue tickets' : 'Xác nhận nhóm, tạo vé')}
                  </Button>
                  <Button type="button" size="sm" variant="secondary" disabled={isReviewingRequest} onClick={() => void reviewBookingRequest('reject', group)}>
                    {group.passengers.length === 1
                      ? (isEnglish ? 'Reject request' : 'Từ chối yêu cầu')
                      : (isEnglish ? 'Reject group' : 'Từ chối nhóm')}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 xl:grid-cols-4 dark:border-slate-800">
          <div className="relative sm:col-span-2 xl:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isEnglish ? 'Search ticket, PNR, flight, passenger, or seat...' : 'Tìm vé, PNR, chuyến bay, hành khách, ghế...'}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={flightFilter}
            onChange={(event) => setFlightFilter(event.target.value)}
            className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter by flight' : 'Lọc theo chuyến bay'}
          >
            <option value="All">{isEnglish ? 'All flights' : 'Tất cả chuyến bay'}</option>
            {flights.map((flight) => (
              <option key={flight.ma_chuyenbay} value={flight.ma_chuyenbay}>
                {flight.ma_chuyenbay} - {flight.diem_di} → {flight.diem_den}
              </option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value as 'All' | TicketClass)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter by ticket class' : 'Lọc theo hạng vé'}
          >
            <option value="All">{isEnglish ? 'All ticket classes' : 'Tất cả hạng vé'}</option>
            <option value="Thuong gia">{isEnglish ? 'Business' : 'Thương gia'}</option>
            <option value="Pho thong dac biet">{isEnglish ? 'Premium economy' : 'Phổ thông đặc biệt'}</option>
            <option value="Pho thong">{isEnglish ? 'Economy' : 'Phổ thông'}</option>
          </select>
          <select
            value={paymentStatusFilter}
            onChange={(event) => setPaymentStatusFilter(event.target.value as PaymentStatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter payment status' : 'Lọc trạng thái thanh toán'}
          >
            <option value="All">{isEnglish ? 'All payment statuses' : 'Tất cả thanh toán'}</option>
            <option value="confirmed">{isEnglish ? 'Payment confirmed' : 'Đã xác nhận tiền'}</option>
            <option value="pending">{isEnglish ? 'Transfer awaiting verification' : 'Chờ đối chiếu chuyển khoản'}</option>
            <option value="none">{isEnglish ? 'No payment recorded' : 'Chưa ghi nhận'}</option>
          </select>
          <input
            type="date"
            value={bookingDateFilter}
            onChange={(event) => setBookingDateFilter(event.target.value)}
            aria-label={isEnglish ? 'Filter by booking date' : 'Lọc theo ngày đặt vé'}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label={isEnglish ? 'Filter ticket status' : 'Lọc trạng thái vé'}
          >
            <option value="All">{isEnglish ? 'All statuses' : 'Tất cả trạng thái'}</option>
            <option value="Da dat">{isEnglish ? 'Booked' : 'Đã đặt'}</option>
            <option value="Da check-in">{isEnglish ? 'Checked in' : 'Đã check-in'}</option>
            <option value="Da huy">{isEnglish ? 'Cancelled' : 'Đã hủy'}</option>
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
          <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
            <Loader2 size={18} className="animate-spin" />
            {isEnglish ? 'Loading tickets...' : 'Đang tải vé...'}
          </div>
        ) : loadError ? null : filteredTickets.length === 0 ? (
          <EmptyState title={tickets.length === 0 ? (isEnglish ? 'No tickets yet' : 'Chưa có vé') : (isEnglish ? 'No tickets found' : 'Không tìm thấy vé')} description={tickets.length === 0 ? (isEnglish ? 'Create a ticket for an upcoming flight.' : 'Tạo vé mới cho chuyến bay sắp khởi hành.') : (isEnglish ? 'Try changing your search or filters.' : 'Thử thay đổi từ khóa hoặc bộ lọc.')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                <tr>
                  <th className="px-5 py-3">{isEnglish ? 'Ticket / PNR' : 'Vé / PNR'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Flight' : 'Chuyến bay'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Passenger' : 'Hành khách'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Class' : 'Hạng vé'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Seat' : 'Ghế'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Payment' : 'Thanh toán'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Fare' : 'Giá vé'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Booking date' : 'Ngày đặt'}</th>
                  <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                  <th className="px-5 py-3 text-right">{isEnglish ? 'Actions' : 'Thao tác'}</th>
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
                      <span className="block text-xs text-slate-500">{formatDate(ticket.gio_khoihanh, isEnglish)}{ticket.ma_cong ? ` · ${isEnglish ? 'Gate' : 'Cổng'} ${ticket.ma_cong}` : ''}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-medium">{ticket.ho_ten}</span>
                      <span className="text-xs text-slate-500">{ticket.ma_hk}</span>
                    </td>
                    <td className="px-5 py-4">{ticketClassLabel(ticket.hang_ve, isEnglish)}</td>
                    <td className="px-5 py-4 font-mono font-semibold">{ticket.so_ghe}</td>
                    <td className="px-5 py-4">
                      <span className="block">{paymentLabel(ticket.phuong_thuc_thanh_toan, isEnglish)}</span>
                      <span className="text-xs text-slate-500">{paymentStatusLabel(ticket, isEnglish)}</span>
                    </td>
                    <td className="px-5 py-4">{formatPrice(ticket.gia_ve, isEnglish)}</td>
                    <td className="px-5 py-4">{formatDate(ticket.ngay_dat, isEnglish)}</td>
                    <td className="px-5 py-4"><Badge value={statusLabel(ticket.trang_thai, isEnglish)} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {ticket.trang_thai === 'Da dat' && isUpcoming(ticket.gio_khoihanh) && (
                          <Button type="button" variant="ghost" size="sm" icon={<Check size={16} />} disabled={busyId !== null || isCheckingIn} onClick={() => openCheckIn(ticket)} aria-label={`Check-in ${ticket.ma_ve}`} />
                        )}
                        {ticket.trang_thai === 'Da dat' && (
                          <>
                            <Button type="button" variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(ticket)} aria-label={`${isEnglish ? 'Edit' : 'Sửa'} ${ticket.ma_ve}`} />
                            <Button type="button" variant="ghost" size="sm" icon={<X size={16} />} disabled={busyId !== null} onClick={() => void performAction(ticket, 'cancel')} aria-label={`${isEnglish ? 'Cancel' : 'Hủy'} ${ticket.ma_ve}`} />
                            {ticket.phuong_thuc_thanh_toan === null && <Button type="button" variant="ghost" size="sm" icon={busyId === ticket.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} disabled={busyId !== null} onClick={() => void performAction(ticket, 'delete')} aria-label={`${isEnglish ? 'Delete' : 'Xóa'} ${ticket.ma_ve}`} />}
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
        {isEnglish
          ? 'Only booked tickets with no payment record can be deleted. Tickets with payment history can be cancelled but their history is retained; checked-in and cancelled tickets are kept for history. Check-in is recorded on the ticket, so flights with tickets cannot be deleted.'
          : 'Chỉ vé đã đặt, chưa có giao dịch thanh toán mới có thể xóa. Vé có lịch sử thanh toán chỉ có thể hủy để giữ lại giao dịch; vé đã check-in và đã hủy cũng được lưu làm lịch sử. Check-in được ghi trên vé nên chuyến bay còn vé sẽ không thể xóa.'}
      </p>

      <Modal
        open={modalOpen}
        onClose={() => { if (!isSaving) setModalOpen(false) }}
        title={editingId === null ? (isEnglish ? 'Direct ticket sale' : 'Bán vé trực tiếp') : (isEnglish ? 'Update ticket' : 'Cập nhật vé')}
        description={editingId === null
          ? (isEnglish ? 'Airport counter: choose or register the passenger, collect payment, and complete check-in.' : 'Tại sân bay: chọn hoặc tạo hồ sơ hành khách, thu tiền rồi hoàn tất check-in.')
          : (isEnglish ? 'Update the ticket details. The fare cannot be changed when a payment record exists.' : 'Cập nhật thông tin vé. Vé đã có giao dịch không thể thay đổi giá.')}
      >
        <form onSubmit={saveTicket} className="space-y-4">
          <label className="block text-sm font-medium">
            {isEnglish ? 'Flight' : 'Chuyến bay'}
            <select required value={editing.ma_chuyenbay} onChange={(event) => setEditing({ ...editing, ma_chuyenbay: event.target.value, so_ghe: '', gia_ve: '' })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
              <option value="">{isEnglish ? 'Select a flight' : 'Chọn chuyến bay'}</option>
              {eligibleFlights.map((flight) => (
                <option key={flight.id} value={flight.ma_chuyenbay}>{flight.ma_chuyenbay} · {flight.diem_di} → {flight.diem_den} · {formatDate(flight.gio_khoihanh, isEnglish)}</option>
              ))}
            </select>
            {editingId === null && availableFlights.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'No flights are available for ticket sales (departure must be more than 30 minutes away).' : 'Không có chuyến bay đang mở bán (còn hơn 30 phút trước giờ khởi hành).'}</span>}
          </label>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">{isEnglish ? 'Passenger' : 'Hành khách'}</span>
              {editingId === null && (
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant={passengerMode === 'existing' ? 'primary' : 'secondary'} onClick={() => setPassengerMode('existing')}>
                    {isEnglish ? 'Existing passenger' : 'Khách đã có'}
                  </Button>
                  <Button type="button" size="sm" variant={passengerMode === 'new' ? 'primary' : 'secondary'} onClick={() => setPassengerMode('new')}>
                    {isEnglish ? 'New passenger' : 'Khách mới'}
                  </Button>
                </div>
              )}
            </div>
            {passengerMode === 'existing' || editingId !== null ? (
              <label className="block text-sm font-medium">
                <select required value={editing.ma_hk} onChange={(event) => setEditing({ ...editing, ma_hk: event.target.value })} className="h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800">
                  <option value="">{isEnglish ? 'Select a passenger' : 'Chọn hành khách'}</option>
                  {eligiblePassengers.map((passenger) => <option key={passenger.id} value={passenger.ma_hk}>{passenger.ma_hk} · {passenger.ho_ten}{passenger.trang_thai === 'Inactive' ? (isEnglish ? ' (Inactive)' : ' (Ngừng hoạt động)') : ''}</option>)}
                </select>
                {activePassengers.length === 0 && <span className="mt-1 block text-xs text-amber-600">{isEnglish ? 'There are no active passenger records.' : 'Chưa có hồ sơ hành khách đang hoạt động.'}</span>}
              </label>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  {isEnglish ? 'Full name' : 'Họ và tên'}
                  <input required maxLength={100} value={newPassenger.ho_ten} onChange={(event) => setNewPassenger({ ...newPassenger, ho_ten: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
                </label>
                <label className="block text-sm font-medium">
                  {isEnglish ? 'ID / Passport' : 'CCCD / Hộ chiếu'}
                  <input required maxLength={30} value={newPassenger.cccd_passport} onChange={(event) => setNewPassenger({ ...newPassenger, cccd_passport: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
                </label>
                <label className="block text-sm font-medium">
                  {isEnglish ? 'Nationality' : 'Quốc tịch'}
                  <input maxLength={80} value={newPassenger.quoc_tich} onChange={(event) => setNewPassenger({ ...newPassenger, quoc_tich: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
                </label>
                <label className="block text-sm font-medium">
                  {isEnglish ? 'Phone (optional)' : 'Số điện thoại (không bắt buộc)'}
                  <input maxLength={20} value={newPassenger.so_dien_thoai} onChange={(event) => setNewPassenger({ ...newPassenger, so_dien_thoai: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
                </label>
                <label className="block text-sm font-medium sm:col-span-2">
                  {isEnglish ? 'Email (optional)' : 'Email (không bắt buộc)'}
                  <input type="email" maxLength={100} value={newPassenger.email} onChange={(event) => setNewPassenger({ ...newPassenger, email: event.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" />
                </label>
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-medium text-slate-500">{isEnglish ? 'Seat class' : 'Hạng ghế'}</p>
              <p className="mt-1 font-semibold">
                {editing.so_ghe
                  ? ticketClassLabel(editing.hang_ve, isEnglish)
                  : (isEnglish ? 'Select a seat' : 'Chọn ghế trên sơ đồ')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-medium text-slate-500">{isEnglish ? 'Fare due' : 'Giá vé áp dụng'}</p>
              <p className="mt-1 font-semibold">
                {editing.so_ghe
                  ? formatPrice(Number(editing.gia_ve), isEnglish)
                  : '—'}
              </p>
              {editingId === null && hasLastMinuteDiscount(selectedFlight, clockNow) && (
                <p className="mt-1 text-xs font-semibold text-orange-700 dark:text-orange-300">
                  {editing.so_ghe
                    ? (isEnglish ? 'Last-minute offer -20% applied.' : 'Áp dụng ưu đãi giờ chót -20%')
                    : (isEnglish ? 'Last-minute offer -20%; fare updates when a seat class is selected.' : 'Áp dụng ưu đãi giờ chót -20%; giá tự cập nhật khi chọn ghế/hạng vé.')}
                </p>
              )}
              {editingId === null && selectedFlight && !isFlightBookingOpen(selectedFlight, clockNow) && (
                <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {isEnglish ? 'Ticket sales close 30 minutes before departure.' : 'Đã ngừng nhận bán vé vì chuyến bay còn 30 phút hoặc ít hơn.'}
                </p>
              )}
            </div>
          </div>
          <section aria-label={isEnglish ? 'Aircraft seat map' : 'Sơ đồ chỗ ngồi máy bay'} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{isEnglish ? 'Seat map' : 'Sơ đồ chỗ ngồi'}</h3>
            </div>
            {seatCapacity !== null && seatCapacity > 0 ? (
              <>
                <SeatMap
                  capacity={seatCapacity}
                  reservations={seatReservations}
                  isEnglish={isEnglish}
                  selectedSeat={editing.so_ghe}
                  aircraftModel={selectedFlight?.dong_may_bay}
                  excludedTicketSeat={editingId === null ? undefined : tickets.find((ticket) => ticket.id === editingId)?.so_ghe}
                  lockedTicketClass={lockedTicketClass}
                  onSelectSeat={(seat) => {
                    if (editingId === null && !isFlightBookingOpen(selectedFlight)) {
                      addToast(isEnglish
                        ? 'This flight is no longer available for ticket sales.'
                        : 'Chuyến bay chỉ còn 30 phút hoặc ít hơn trước giờ khởi hành, không thể bán vé.', 'error')
                      return
                    }
                    const ticketClass = getSeatClass(seat, seatCapacity ?? 0)
                    if (!ticketClass) return
                    setEditing({
                      ...editing,
                      so_ghe: seat,
                      hang_ve: lockedTicketClass ?? ticketClass,
                      gia_ve: lockedTicketClass ? editing.gia_ve : String(fareForFlight(selectedFlight, ticketClass)),
                    })
                  }}
                />
              </>
            ) : (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {isEnglish ? 'Select a flight to view its seat map.' : 'Chọn chuyến bay để xem sơ đồ chỗ ngồi.'}
              </p>
            )}
            <label className="block text-sm font-medium">
              {isEnglish ? 'Selected seat' : 'Ghế đã chọn'}
              <input
                required
                maxLength={10}
                value={editing.so_ghe}
                onChange={(event) => setEditing({ ...editing, so_ghe: event.target.value.toUpperCase() })}
                readOnly={seatCapacity !== null && seatCapacity > 0}
                placeholder={isEnglish ? 'Choose a seat above' : 'Chọn ghế trong sơ đồ'}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 uppercase read-only:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:read-only:bg-slate-900"
              />
            </label>
          </section>
          {editingId === null && (
            <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <legend className="px-1 text-sm font-semibold">{isEnglish ? 'Payment method' : 'Phương thức thanh toán'}</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" name="payment-method" checked={paymentMethod === 'Tien mat'} onChange={() => setPaymentMethod('Tien mat')} />
                  {isEnglish ? 'Cash' : 'Tiền mặt'}
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="payment-method" checked={paymentMethod === 'Chuyen khoan QR'} onChange={() => setPaymentMethod('Chuyen khoan QR')} />
                  {isEnglish ? 'QR transfer' : 'Chuyển khoản QR'}
                </label>
              </div>
              {paymentMethod === 'Tien mat' ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold">{isEnglish ? 'Amount due: ' : 'Số tiền cần thu: '}{formatPrice(Number(editing.gia_ve) || 0, isEnglish)}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold">{isEnglish ? 'Amount due: ' : 'Số tiền cần thanh toán: '}{formatPrice(Number(editing.gia_ve) || 0, isEnglish)}</p>
                  <p className="text-xs text-slate-500">
                    {isEnglish ? 'Ask the customer to scan the QR, then verify the received transfer in the account before confirming.' : 'Đề nghị khách quét mã, sau đó kiểm tra giao dịch đã vào tài khoản trước khi xác nhận.'}
                  </p>
                  <img src="/payment-qr.png" alt={isEnglish ? 'QR transfer code' : 'Mã QR chuyển khoản'} className="mx-auto block w-full max-w-[320px] rounded-xl bg-white object-contain" />
                </div>
              )}
            </fieldset>
          )}
          <p className="text-xs text-slate-500">{isEnglish ? 'Ticket number, PNR, and booking date are generated automatically.' : 'Mã vé, PNR và ngày đặt được hệ thống tự tạo.'}</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={isSaving} onClick={() => setModalOpen(false)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
            <Button type="submit" loading={isSaving} disabled={isSaving || (editingId === null && !isFlightBookingOpen(selectedFlight, clockNow))}>{editingId === null
              ? paymentMethod === 'Tien mat'
                ? (isEnglish ? 'Customer paid cash' : 'Khách đã thanh toán tiền mặt')
                : (isEnglish ? 'Customer paid by bank transfer' : 'Khách đã thanh toán qua ngân hàng')
              : (isEnglish ? 'Save changes' : 'Lưu thay đổi')}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={checkingInTicket !== null}
        onClose={() => { if (!isCheckingIn) setCheckingInTicket(null) }}
        title={isEnglish ? 'Payment verification and check-in' : 'Đối chiếu thanh toán & check-in'}
        description={isEnglish
          ? 'Verify the booking payment before completing check-in.'
          : 'Đối chiếu khoản thanh toán của yêu cầu đặt vé trước khi hoàn tất check-in.'}
      >
        {checkingInTicket && (
          <form onSubmit={submitCheckIn} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-white/[0.04]">
              <p className="font-semibold">{checkingInTicket.ho_ten} · {checkingInTicket.ma_ve}</p>
              <p className="mt-1 text-xs text-slate-500">{checkingInTicket.ma_chuyenbay} · {checkingInTicket.so_ghe}</p>
              <p className="mt-2 font-semibold">{isEnglish ? 'Ticket fare: ' : 'Giá vé: '}{formatPrice(checkingInTicket.gia_ve, isEnglish)}</p>
              {checkingInTicket.nguon_xac_nhan_thanh_toan === 'Mo phong' && (
                <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {isEnglish
                    ? 'This payment has not been confirmed by the bank.'
                    : 'Khoản thanh toán này chưa được ngân hàng xác nhận.'}
                </p>
              )}
            </div>
            {checkingInTicket.trang_thai_thanh_toan === 'Da thanh toan' && (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                {isEnglish ? 'Payment is already recorded. Complete check-in.' : 'Thanh toán đã được ghi nhận. Có thể hoàn tất check-in.'}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" disabled={isCheckingIn} onClick={() => setCheckingInTicket(null)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" loading={isCheckingIn}>
                {checkingInTicket.trang_thai_thanh_toan === 'Da thanh toan'
                  ? (isEnglish ? 'Complete check-in' : 'Hoàn tất check-in')
                  : (isEnglish ? 'Confirm payment & check-in' : 'Xác nhận thanh toán & check-in')}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={reviewingGroup !== null}
        onClose={() => { if (!isReviewingRequest) setReviewingGroup(null) }}
        title={reviewingGroup?.passengers.length === 1
          ? (isEnglish ? 'Confirm booking request' : 'Xác nhận yêu cầu đặt vé')
          : (isEnglish ? 'Confirm group booking' : 'Xác nhận yêu cầu đặt nhóm')}
        description={isEnglish
          ? 'Check a distinct available seat for every passenger. Pending bank transfers are verified at airport check-in.'
          : 'Kiểm tra ghế riêng còn trống cho từng hành khách. Khoản chuyển khoản đang chờ sẽ được đối chiếu tại quầy check-in.'}
      >
        {reviewingGroup && (
          <form onSubmit={(event) => {
            event.preventDefault()
            void reviewBookingRequest('approve', reviewingGroup)
          }} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-white/[0.04]">
              <p className="font-semibold">{reviewingGroup.code} · {reviewingGroup.ma_chuyenbay}</p>
              <p className="mt-1 text-xs text-slate-500">
                {reviewingGroup.passengers[0]?.diem_di} → {reviewingGroup.passengers[0]?.diem_den}
                {reviewingGroup.passengers[0]?.gio_khoihanh ? ` · ${formatDate(reviewingGroup.passengers[0].gio_khoihanh, isEnglish)}` : ''}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {reviewingGroup.passengers.map((passenger, index) => (
                <button
                  key={passenger.id}
                  type="button"
                  onClick={() => setSelectedApprovalPassengerId(passenger.id)}
                  className={`rounded-xl border p-3 text-left text-sm ${
                    passenger.id === selectedApprovalPassengerId
                      ? 'border-[#d8754e] bg-[#d8754e]/10'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className="block font-semibold">{index + 1}. {passenger.ho_ten}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {ticketClassLabel(passenger.hang_ve, isEnglish)} · {formatPrice(passenger.gia_ve, isEnglish)} · {isEnglish ? 'Preferred' : 'Ưu tiên'} {passenger.ghe_uu_tien ?? '—'} · {isEnglish ? 'Assigned' : 'Xác nhận'} {approvalSeats[passenger.id] || '—'}
                  </span>
                </button>
              ))}
            </div>
            {approvalPassenger && (
              <>
            <label className="block text-sm font-medium">
              {isEnglish ? `Assigned seat for ${approvalPassenger.ho_ten}` : `Ghế xác nhận cho ${approvalPassenger.ho_ten}`}
              <input required maxLength={10} value={approvalSeat} readOnly className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 uppercase read-only:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:read-only:bg-slate-900" />
            </label>
            <section aria-label={isEnglish ? 'Seat map' : 'Sơ đồ chỗ ngồi'} className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <h3 className="text-sm font-semibold">{isEnglish ? 'Choose a distinct available seat' : 'Chọn ghế còn trống, không trùng hành khách khác'}</h3>
              <SeatMap
                capacity={approvalCapacity}
                reservations={approvalReservations}
                isEnglish={isEnglish}
                selectedSeat={approvalSeat}
                lockedTicketClass={approvalPassenger.hang_ve}
                onSelectSeat={(seat) => {
                  setApprovalSeats((current) => ({ ...current, [approvalPassenger.id]: seat }))
                }}
              />
            </section>
            <p className="text-sm font-semibold">
              {isEnglish ? 'Fare due: ' : 'Giá vé áp dụng: '}
              {approvalPassenger ? formatPrice(approvalPassenger.gia_ve, isEnglish) : '—'}
            </p>
            {approvalPassenger && approvalPassenger.gia_ve < SEAT_CLASS_PRICES[approvalPassenger.hang_ve] && (
              <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                {isEnglish ? 'Last-minute offer -20% applied.' : 'Đã áp dụng ưu đãi giờ chót -20%.'}
              </p>
            )}
              </>
            )}
            <p className="text-xs leading-5 text-amber-700 dark:text-amber-400">
              {reviewingGroup.nguon_xac_nhan_thanh_toan === 'Mo phong'
                ? (isEnglish
                  ? 'This transfer has not been confirmed by the bank. Staff must verify the received funds at check-in.'
                  : 'Khoản chuyển khoản chưa được ngân hàng xác nhận. Nhân viên cần đối chiếu tiền thực nhận tại quầy check-in.')
                : reviewingGroup.trang_thai_thanh_toan === 'Da thanh toan'
                  ? (isEnglish
                    ? `Payment was already recorded. Confirming ${reviewingGroup.passengers.length === 1 ? 'the booking' : 'the group'} only assigns seats and issues tickets.`
                    : `Khoản thanh toán đã được ghi nhận. Xác nhận ${reviewingGroup.passengers.length === 1 ? 'yêu cầu' : 'nhóm'} sẽ gán ghế và tạo vé.`)
                  : reviewingGroup.trang_thai_thanh_toan === 'Cho xac nhan'
                    ? (isEnglish
                      ? 'The transfer is still pending verification. Tickets will retain a pending payment until staff confirms the received funds at check-in.'
                      : 'Chuyển khoản đang chờ đối chiếu. Vé sẽ giữ trạng thái chờ thanh toán đến khi nhân viên xác nhận tiền thực nhận tại quầy check-in.')
                    : (isEnglish
                      ? 'No transfer is recorded yet. Verify the bank transfer before confirming payment.'
                      : 'Chưa ghi nhận chuyển khoản. Hãy đối chiếu giao dịch ngân hàng trước khi xác nhận thanh toán.')}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" disabled={isReviewingRequest} onClick={() => setReviewingGroup(null)}>{isEnglish ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" loading={isReviewingRequest} disabled={!allGroupSeatsSelected}>
                {reviewingGroup.passengers.length === 1
                  ? (isEnglish ? 'Confirm, issue ticket' : 'Xác nhận, tạo vé')
                  : (isEnglish ? `Confirm group (${reviewingGroup.passengers.length})` : 'Xác nhận nhóm, tạo vé')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  )
}
