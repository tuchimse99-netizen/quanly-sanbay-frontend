import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Globe, Plane, ShieldCheck, Tag, Ticket, X } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PublicBookingChatWidget } from '../components/common/PublicBookingChatWidget'
import { PublicCustomerAccount } from '../components/common/PublicCustomerAccount'
import type { CustomerAccount, CustomerPassengerProfile } from '../components/common/PublicCustomerAccount'
import { SeatMap } from '../components/common/SeatMap'
import type { SeatReservation } from '../components/common/SeatMap'
import { ThemeToggleButton } from '../components/common/ThemeToggleButton'
import { api } from '../lib/api'
import { flightDisplayStatusLabel } from '../lib/flightStatus'
import { airportLabel, domesticAirports } from '../lib/vietnamAirports'
import { effectiveSeatCapacity, hasLastMinuteDiscount, isFlightBookingOpen, seatClassAvailability, SEAT_CLASS_BENEFITS, SEAT_CLASS_ORDER, SEAT_CLASS_PRICES } from '../lib/seatConfiguration'
import { useAppStore } from '../store/useAppStore'
import type { FlightScheduleStatus, TicketClass } from '../types'

type PublicFlight = {
  ma_chuyenbay: string
  hang_hang_khong: string
  dong_may_bay?: string | null
  diem_di: string
  diem_den: string
  gio_khoihanh: string
  gio_hacanh: string
  trang_thai_lich: FlightScheduleStatus
  ma_cong: string | null
  suc_chua: number | null
  so_ghe_may_bay?: number | null
  so_ve_da_dat: number
  so_ghe_theo_hang?: Record<TicketClass, number>
  is_booking_open: boolean
  is_last_minute_discount: boolean
  discount_percent: number
  original_prices: Record<TicketClass, number>
  discounted_prices: Record<TicketClass, number>
}

type BookingSearch = {
  origin: string
  destination: string
  departureDate: string
}

type BookingPassenger = {
  ho_ten: string
  cccd_passport: string
  quoc_tich: string
  ngay_sinh: string
  gioi_tinh: 'Nam' | 'Nu' | 'Khac'
  loai_giay_to: 'CCCD'
  ticketClass: TicketClass
  ghe_uu_tien: string
}

type BookingForm = {
  ma_chuyenbay: string
  so_dien_thoai: string
  email: string
  passengers: BookingPassenger[]
  website: string
}

type BookingStep = 'seat' | 'passenger'
type PaymentMethod = 'Tien mat' | 'Chuyen khoan QR'
type OnlinePaymentOption = 'qr' | 'transfer'
type PaymentCheckStatus = 'idle' | 'checking' | 'success'
const FIXED_TRANSFER_DESCRIPTION = 'Chuyen khoan dat ve may bay truc tuyen'
type FareAvailability =
  | { status: 'loading' }
  | { status: 'ready'; seats: Record<TicketClass, number> }
  | { status: 'error'; message: string }

type ApiResponse<T> = {
  status: 'success' | 'error'
  data?: T
  message?: string
}

const blankPassenger = (ticketClass: TicketClass = 'Pho thong'): BookingPassenger => ({
  ho_ten: '',
  cccd_passport: '',
  quoc_tich: 'Việt Nam',
  ngay_sinh: '',
  gioi_tinh: 'Nam',
  loai_giay_to: 'CCCD',
  ticketClass,
  ghe_uu_tien: '',
})

const today = () => {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

const blankSearch = (): BookingSearch => ({
  origin: '',
  destination: '',
  departureDate: '',
})

const blankForm = (passengerCount = 1): BookingForm => ({
  ma_chuyenbay: '',
  so_dien_thoai: '',
  email: '',
  passengers: Array.from({ length: passengerCount }, blankPassenger),
  website: '',
})

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function formatFlightDate(value: string, isEnglish: boolean): string {
  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(isEnglish ? 'en-US' : 'vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function ticketClassLabel(ticketClass: TicketClass, isEnglish: boolean): string {
  const labels: Record<TicketClass, { vi: string; en: string }> = {
    'Thuong gia': { vi: 'Thương gia', en: 'Business' },
    'Pho thong dac biet': { vi: 'Phổ thông đặc biệt', en: 'Premium economy' },
    'Pho thong': { vi: 'Phổ thông', en: 'Economy' },
  }
  return labels[ticketClass][isEnglish ? 'en' : 'vi']
}

function formatPrice(value: number, isEnglish: boolean): string {
  return `${value.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')} ₫`
}

function fareForFlight(flight: PublicFlight | undefined, ticketClass: TicketClass): number {
  const originalPrice = flight?.original_prices?.[ticketClass] ?? SEAT_CLASS_PRICES[ticketClass]
  return hasLastMinuteDiscount(flight)
    ? flight?.discounted_prices?.[ticketClass] ?? Math.round(originalPrice * 0.8)
    : originalPrice
}

function flightAirportLabel(value: string, isEnglish: boolean): string {
  const code = value.match(/\(([A-Z]{3})\)/)?.[1]
  const airport = domesticAirports.find((item) => item.code === code)
  return airport ? airportLabel(airport, isEnglish) : value
}

function flightMatchesAirport(value: string, airportCode: string): boolean {
  const airport = domesticAirports.find((item) => item.code === airportCode)
  if (!airport) return false
  const normalized = value.toLocaleLowerCase('vi')
  return normalized.includes(`(${airportCode})`)
    || normalized.includes(airport.name.toLocaleLowerCase('vi'))
    || normalized.includes(airport.city.toLocaleLowerCase('vi'))
}

export function PublicBookingPage() {
  const theme = useAppStore((state) => state.theme)
  const toggleTheme = useAppStore((state) => state.toggleTheme)
  const language = useAppStore((state) => state.language)
  const toggleLanguage = useAppStore((state) => state.toggleLanguage)
  const isEnglish = language === 'en'

  const [flights, setFlights] = useState<PublicFlight[]>([])
  const [clockNow, setClockNow] = useState(Date.now())
  const [search, setSearch] = useState<BookingSearch>(blankSearch)
  const [defaultTicketClass, setDefaultTicketClass] = useState<TicketClass>('Pho thong')
  const [passengerCount, setPassengerCount] = useState(1)
  const [hasSearched, setHasSearched] = useState(false)
  const [form, setForm] = useState<BookingForm>(() => blankForm())
  const [activePassengerIndex, setActivePassengerIndex] = useState(0)
  const [step, setStep] = useState<BookingStep>('seat')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isBookingCoolingDown, setIsBookingCoolingDown] = useState(false)
  const [isSeatDialogOpen, setIsSeatDialogOpen] = useState(false)
  const [seatReservations, setSeatReservations] = useState<SeatReservation[]>([])
  const [seatMapLoading, setSeatMapLoading] = useState(false)
  const [seatMapError, setSeatMapError] = useState('')
  const [fareAvailability, setFareAvailability] = useState<Record<string, FareAvailability>>({})
  const requestedFareAvailability = useRef(new Set<string>())
  const [error, setError] = useState('')
  const [confirmationCode, setConfirmationCode] = useState('')
  const [confirmationPassengerCount, setConfirmationPassengerCount] = useState(0)
  const [paymentOption, setPaymentOption] = useState<OnlinePaymentOption>('qr')
  const [paymentCheckStatus, setPaymentCheckStatus] = useState<PaymentCheckStatus>('idle')
  const [customerAccount, setCustomerAccount] = useState<CustomerAccount | null>(null)
  const [customerProfiles, setCustomerProfiles] = useState<CustomerPassengerProfile[]>([])
  const [savePassengerProfiles, setSavePassengerProfiles] = useState(false)
  const bookingSubmissionLock = useRef(false)
  const bookingCooldownUntil = useRef(0)
  const bookingCooldownTimer = useRef<number | null>(null)
  const seatDialogTrigger = useRef<HTMLButtonElement | null>(null)
  const seatDialog = useRef<HTMLElement | null>(null)
  const selectedFlightSection = useRef<HTMLElement | null>(null)
  const paymentMethod: PaymentMethod = 'Chuyen khoan QR'

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => () => {
    if (bookingCooldownTimer.current !== null) window.clearTimeout(bookingCooldownTimer.current)
  }, [])

  useEffect(() => {
    if (!isSeatDialogOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSeatDialog()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = seatDialog.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) {
        event.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSeatDialogOpen])

  useEffect(() => {
    if (paymentCheckStatus !== 'checking') return
    const timeoutId = window.setTimeout(() => setPaymentCheckStatus('success'), 5000)
    return () => window.clearTimeout(timeoutId)
  }, [paymentCheckStatus])

  useEffect(() => {
    api.get<ApiResponse<PublicFlight[]>>('/public_booking_api.php')
      .then(({ data }) => {
        if (data.status !== 'success' || !Array.isArray(data.data)) {
          throw new Error(data.message || 'Không thể tải lịch chuyến bay.')
        }
        setFlights(data.data)
      })
      .catch((loadError: unknown) => setError(`Không thể tải chuyến bay: ${getErrorMessage(loadError)}`))
      .finally(() => setIsLoading(false))
  }, [])

  const matchingFlights = useMemo(() => {
    if (!hasSearched) return []
    return flights.filter((flight) => (
      flightMatchesAirport(flight.diem_di, search.origin)
      && flightMatchesAirport(flight.diem_den, search.destination)
      && flight.gio_khoihanh.slice(0, 10) === search.departureDate
      && new Date(`${flight.gio_khoihanh.replace(' ', 'T')}+07:00`).getTime() > clockNow
    ))
  }, [clockNow, flights, hasSearched, search])
  const displayedFlights = useMemo(
    () => hasSearched && matchingFlights.length > 0 ? matchingFlights : flights.slice(0, 8),
    [flights, hasSearched, matchingFlights],
  )

  useEffect(() => {
    let active = true
    const flightsToCheck = displayedFlights.filter((flight) => (
      !flight.so_ghe_theo_hang && !requestedFareAvailability.current.has(flight.ma_chuyenbay)
    ))
    if (flightsToCheck.length === 0) return

    const pendingFlights = new Set(flightsToCheck.map((flight) => flight.ma_chuyenbay))
    for (const flight of flightsToCheck) {
      requestedFareAvailability.current.add(flight.ma_chuyenbay)
    }
    setFareAvailability((current) => ({
      ...current,
      ...Object.fromEntries(flightsToCheck.map((flight) => [flight.ma_chuyenbay, { status: 'loading' }])),
    }))

    Promise.all(flightsToCheck.map(async (flight) => {
      try {
        const { data } = await api.get<ApiResponse<{ capacity: number; reservations: SeatReservation[] }>>('/public_booking_api.php', {
          params: { seat_map: flight.ma_chuyenbay },
        })
        if (data.status !== 'success' || !Array.isArray(data.data?.reservations)) {
          throw new Error(data.message || 'Không thể tải sơ đồ ghế.')
        }
        const occupiedSeats = new Set(
          data.data.reservations
            .filter((reservation) => reservation.trang_thai !== 'Da huy')
            .map((reservation) => reservation.so_ghe),
        )
        pendingFlights.delete(flight.ma_chuyenbay)
        return [
          flight.ma_chuyenbay,
          { status: 'ready', seats: seatClassAvailability(data.data.capacity, occupiedSeats) } satisfies FareAvailability,
        ] as const
      } catch (availabilityError) {
        pendingFlights.delete(flight.ma_chuyenbay)
        requestedFareAvailability.current.delete(flight.ma_chuyenbay)
        return [
          flight.ma_chuyenbay,
          { status: 'error', message: getErrorMessage(availabilityError) } satisfies FareAvailability,
        ] as const
      }
    })).then((results) => {
      if (!active) return
      setFareAvailability((current) => ({ ...current, ...Object.fromEntries(results) }))
    })

    return () => {
      active = false
      pendingFlights.forEach((flightCode) => requestedFareAvailability.current.delete(flightCode))
    }
  }, [displayedFlights])

  const selectedFlight = useMemo(
    () => flights.find((flight) => flight.ma_chuyenbay === form.ma_chuyenbay),
    [flights, form.ma_chuyenbay],
  )
  const seatMapCapacity = selectedFlight
    ? effectiveSeatCapacity(selectedFlight.so_ghe_may_bay ?? selectedFlight.suc_chua)
    : 0
  const selectedFlightRemainingSeats = selectedFlight
    ? Math.max(0, seatMapCapacity - selectedFlight.so_ve_da_dat)
    : 0
  const activePassenger = form.passengers[activePassengerIndex]
  const allSeatsSelected = form.passengers.length > 0
    && form.passengers.every((passenger) => Boolean(passenger.ghe_uu_tien))
    && new Set(form.passengers.map((passenger) => passenger.ghe_uu_tien)).size === form.passengers.length
  const estimatedTotal = form.passengers.reduce((total, passenger) => {
    return total + fareForFlight(selectedFlight, passenger.ticketClass)
  }, 0)

  const seatReservationsForActivePassenger = useMemo(() => [
    ...seatReservations,
    ...form.passengers
      .filter((passenger, index) => index !== activePassengerIndex && passenger.ghe_uu_tien)
      .map((passenger) => ({
        so_ghe: passenger.ghe_uu_tien,
        trang_thai: 'Dang giu cho' as const,
      })),
  ], [activePassengerIndex, form.passengers, seatReservations])
  useEffect(() => {
    if (!form.ma_chuyenbay) {
      setSeatReservations([])
      setSeatMapError('')
      setSeatMapLoading(false)
      return
    }

    let active = true
    setSeatMapLoading(true)
    setSeatMapError('')
    setSeatReservations([])
    api.get<ApiResponse<{ capacity: number; reservations: SeatReservation[] }>>('/public_booking_api.php', {
      params: { seat_map: form.ma_chuyenbay },
    })
      .then(({ data }) => {
        if (data.status !== 'success' || !Array.isArray(data.data?.reservations)) {
          throw new Error(data.message || 'Không thể tải sơ đồ ghế.')
        }
        if (active) setSeatReservations(data.data.reservations)
      })
      .catch((loadError: unknown) => {
        if (active) setSeatMapError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setSeatMapLoading(false)
      })
    return () => { active = false }
  }, [form.ma_chuyenbay])

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (search.origin === search.destination) {
      setError('Điểm đi và điểm đến phải khác nhau.')
      return
    }
    if (search.departureDate < today()) {
      setError('Ngày khởi hành không thể ở trong quá khứ.')
      return
    }
    setError('')
    setPaymentCheckStatus('idle')
    setHasSearched(true)
    setDefaultTicketClass('Pho thong')
    setPassengerCount(1)
    const primaryProfile = customerProfiles[0]
    setForm({
      ...blankForm(1),
      so_dien_thoai: customerAccount?.phone ?? '',
      email: customerAccount?.email ?? '',
      passengers: [primaryProfile ? {
        ...blankPassenger(),
        ho_ten: primaryProfile.ho_ten,
        cccd_passport: primaryProfile.loai_giay_to === 'CCCD' ? primaryProfile.cccd_passport : '',
        quoc_tich: primaryProfile.quoc_tich,
        ngay_sinh: primaryProfile.ngay_sinh,
        gioi_tinh: primaryProfile.gioi_tinh,
        loai_giay_to: 'CCCD',
      } : { ...blankPassenger(), ho_ten: customerAccount?.full_name ?? '' }],
    })
    setActivePassengerIndex(0)
    setStep('seat')
  }

  const openSeatDialog = (trigger?: HTMLButtonElement) => {
    if (trigger) seatDialogTrigger.current = trigger
    setIsSeatDialogOpen(true)
  }

  const closeSeatDialog = () => {
    setIsSeatDialogOpen(false)
    window.requestAnimationFrame(() => seatDialogTrigger.current?.focus())
  }

  const continueToPassengerDetails = () => {
    setStep('passenger')
    setError('')
    setIsSeatDialogOpen(false)
    window.setTimeout(() => {
      selectedFlightSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      selectedFlightSection.current?.focus({ preventScroll: true })
    }, 0)
  }

  const selectFlight = (
    flight: PublicFlight,
    ticketClass: TicketClass,
    availablePassengers: number,
    trigger?: HTMLButtonElement,
  ) => {
    if (!isFlightBookingOpen(flight)) {
      setError('Chuyến bay chỉ còn 30 phút hoặc ít hơn trước giờ khởi hành, không thể đặt vé.')
      return
    }
    const nextPassengerCount = Math.max(1, Math.min(passengerCount, availablePassengers, 9))
    setDefaultTicketClass(ticketClass)
    setPassengerCount(nextPassengerCount)
    setForm((current) => ({
      ...current,
      ma_chuyenbay: flight.ma_chuyenbay,
      passengers: Array.from({ length: nextPassengerCount }, (_, index) => ({
        ...(current.passengers[index] ?? blankPassenger(ticketClass)),
        ticketClass,
        ghe_uu_tien: '',
      })),
    }))
    setActivePassengerIndex(0)
    setStep('seat')
    setError('')
    setPaymentCheckStatus('idle')
    openSeatDialog(trigger)
  }

  const updatePassenger = (index: number, patch: Partial<BookingPassenger>) => {
    setForm((current) => ({
      ...current,
      passengers: current.passengers.map((passenger, passengerIndex) => (
        passengerIndex === index ? { ...passenger, ...patch } : passenger
      )),
    }))
  }

  const handleCustomerAuthenticated = (customer: CustomerAccount, profiles: CustomerPassengerProfile[]) => {
    setCustomerAccount(customer)
    setCustomerProfiles(profiles)
    setForm((current) => {
      const primaryProfile = profiles[0]
      const passengers = [...current.passengers]
      if (passengers[0]) {
        const hasExistingPassengerDetails = Boolean(
          passengers[0].ho_ten.trim()
          || passengers[0].cccd_passport.trim()
          || passengers[0].ngay_sinh,
        )
        passengers[0] = {
          ...passengers[0],
          ho_ten: passengers[0].ho_ten || primaryProfile?.ho_ten || customer.full_name,
          cccd_passport: passengers[0].cccd_passport || (primaryProfile?.loai_giay_to === 'CCCD' ? primaryProfile.cccd_passport : ''),
          quoc_tich: primaryProfile && passengers[0].quoc_tich === 'Việt Nam' ? primaryProfile.quoc_tich : passengers[0].quoc_tich,
          ngay_sinh: passengers[0].ngay_sinh || primaryProfile?.ngay_sinh || '',
          gioi_tinh: primaryProfile && !hasExistingPassengerDetails ? primaryProfile.gioi_tinh : passengers[0].gioi_tinh,
          loai_giay_to: 'CCCD',
        }
      }
      return {
        ...current,
        so_dien_thoai: current.so_dien_thoai || customer.phone,
        email: current.email || customer.email,
        passengers,
      }
    })
  }

  const handleCustomerSignedOut = () => {
    setCustomerAccount(null)
    setCustomerProfiles([])
    setSavePassengerProfiles(false)
  }

  const updateBookingPassengerCount = (count: number) => {
    setPassengerCount(count)
    setForm((current) => ({
      ...current,
      passengers: Array.from({ length: count }, (_, index) => current.passengers[index] ?? blankPassenger(defaultTicketClass)),
    }))
    setActivePassengerIndex(0)
    setStep('seat')
    setError('')
  }

  const submitCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (bookingSubmissionLock.current || Date.now() < bookingCooldownUntil.current) return
    if (!selectedFlight) {
      setError('Vui lòng chọn chuyến bay trước.')
      setStep('seat')
      return
    }
    if (!isFlightBookingOpen(selectedFlight)) {
      setError('Chuyến bay chỉ còn 30 phút hoặc ít hơn trước giờ khởi hành, không thể đặt vé.')
      setStep('seat')
      return
    }
    if (!form.so_dien_thoai.trim() && !form.email.trim()) {
      setError('Vui lòng cung cấp số điện thoại hoặc email liên hệ.')
      return
    }
    if (!allSeatsSelected) {
      setError('Vui lòng chọn một ghế riêng, còn trống cho từng hành khách.')
      setStep('seat')
      openSeatDialog()
      return
    }
    if (new Set(form.passengers.map((passenger) => passenger.cccd_passport.trim().toLocaleUpperCase('vi'))).size !== form.passengers.length) {
      setError('Mỗi hành khách cần nhập một giấy tờ tùy thân riêng.')
      return
    }

    bookingSubmissionLock.current = true
    bookingCooldownUntil.current = Date.now() + 3000
    setIsBookingCoolingDown(true)
    if (bookingCooldownTimer.current !== null) window.clearTimeout(bookingCooldownTimer.current)
    bookingCooldownTimer.current = window.setTimeout(() => setIsBookingCoolingDown(false), 3000)
    setIsSubmitting(true)
    setError('')
    try {
      const { data } = await api.post<ApiResponse<{
        ma_yeu_cau: string
        so_hanh_khach: number
        saved_profiles?: CustomerPassengerProfile[]
      }>>('/public_booking_api.php', {
        ma_chuyenbay: form.ma_chuyenbay,
        so_dien_thoai: form.so_dien_thoai.trim() || null,
        email: form.email.trim() || null,
        save_passenger_profiles: customerAccount !== null && savePassengerProfiles,
        passengers: form.passengers.map(({ ticketClass, ...passenger }) => ({
          ...passenger,
          ho_ten: passenger.ho_ten.trim(),
          cccd_passport: passenger.cccd_passport.trim(),
          quoc_tich: passenger.quoc_tich.trim(),
          ngay_sinh: passenger.ngay_sinh,
          gioi_tinh: passenger.gioi_tinh,
          loai_giay_to: passenger.loai_giay_to,
          ghe_uu_tien: passenger.ghe_uu_tien.trim().toUpperCase(),
          hang_ve: ticketClass,
        })),
        phuong_thuc_thanh_toan: paymentMethod,
        so_tien_chuyen_khoan: paymentMethod === 'Chuyen khoan QR' ? estimatedTotal : null,
        website: form.website,
      })
      if (data.status !== 'success' || !data.data?.ma_yeu_cau) {
        throw new Error(data.message || 'Không thể gửi yêu cầu đặt vé.')
      }
      if (Array.isArray(data.data.saved_profiles)) {
        setCustomerProfiles(data.data.saved_profiles)
      }
      setConfirmationCode(data.data.ma_yeu_cau)
      setConfirmationPassengerCount(data.data.so_hanh_khach ?? form.passengers.length)
      setForm(blankForm())
      setPaymentOption('qr')
      setPaymentCheckStatus('idle')
      setStep('seat')
      setIsSeatDialogOpen(false)
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      bookingSubmissionLock.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative isolate min-h-screen bg-[url('/airport-bg.jpg')] bg-cover bg-center bg-fixed text-slate-900 dark:text-[#f5efe5]">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 transition-colors"
        style={{ backgroundColor: theme === 'dark' ? 'rgba(11, 15, 25, 0.82)' : 'rgba(244, 249, 253, 0.10)' }}
      />
      <header className="border-b border-[#e5e0dc] bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#11131d]/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-3 px-3 py-3 sm:flex-nowrap sm:px-5 sm:py-4 lg:px-8">
          <Link to="/dat-ve" className="flex items-center gap-3" aria-label={isEnglish ? '5AE Airport booking' : 'Đặt vé 5AE Sân Bay'}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-[#bd5b3b] via-[#d8754e] to-[#c9a66b] shadow-lg shadow-[#bd5b3b]/20">
              <Plane size={19} />
            </span>
            <span>
              <span className="block text-sm font-bold tracking-wide">5AE SÂN BAY</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a75a3d] dark:text-[#d49a7d]">{isEnglish ? 'Online booking' : 'Đặt vé trực tuyến'}</span>
            </span>
          </Link>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <PublicCustomerAccount
              isEnglish={isEnglish}
              onAuthenticated={handleCustomerAuthenticated}
              onSignedOut={handleCustomerSignedOut}
            />
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={isEnglish ? 'Switch to Vietnamese' : 'Switch to English'}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e8dfd6] bg-white/65 px-3 text-xs font-bold text-slate-700 shadow-sm transition hover:border-[#d8754e]/40 hover:bg-[#fffaf6] dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-200 dark:hover:bg-white/[0.08]"
            >
              <Globe size={14} className="text-[#b95838] dark:text-[#e79070]" />
              <span>{language === 'en' ? 'EN' : 'VI'}</span>
            </button>
            <ThemeToggleButton
              theme={theme}
              onToggle={toggleTheme}
              ariaLabel={isEnglish ? `Switch to ${theme === 'light' ? 'dark' : 'light'} mode` : `Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e8dfd6] bg-white/65 text-slate-600 shadow-sm transition hover:border-[#c9a66b]/50 hover:bg-[#fffaf1] dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-300 dark:hover:bg-white/[0.08]"
            />
            <Link to="/login" className="rounded-xl border border-[#e8dfd6] px-4 py-2 text-sm text-slate-700 transition hover:border-[#d8754e]/50 hover:text-[#a95034] dark:border-white/10 dark:text-slate-300 dark:hover:text-white">
              {isEnglish ? 'Staff login' : 'Dành cho nhân viên'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-10 px-5 py-10 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-14">
        <section className="flex flex-col justify-start">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#d8754e]/25 bg-[#d8754e]/10 px-3 py-1.5 text-xs font-semibold text-[#a95034] dark:text-[#e9a385]">
            <Ticket size={14} /> {isEnglish ? 'Find a flight and request a booking' : 'Tìm chuyến bay và gửi yêu cầu đặt vé'}
          </span>
          <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            {isEnglish ? 'Let’s start your' : 'Cùng nhau bắt đầu'}
            <span className="block bg-gradient-to-r from-[#e79070] to-[#c9a66b] bg-clip-text text-transparent">{isEnglish ? 'journey together.' : 'hành trình.'}</span>
          </h1>
          <p className="mt-5 max-w-xl rounded-xl bg-white/75 px-3.5 py-2.5 text-base font-medium leading-7 text-slate-800 backdrop-blur-sm dark:bg-transparent dark:p-0 dark:font-normal dark:text-slate-300">
            {isEnglish
              ? 'Choose a flight, enter passenger details, and submit a request. Staff will confirm seats and verify any transfer before marking it paid.'
              : 'Chọn chuyến bay, nhập thông tin hành khách và gửi yêu cầu.'}
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#e5e0dc] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.035]">
              <Clock3 size={19} className="text-[#e79070]" />
              <h2 className="mt-3 text-sm font-bold">{isEnglish ? 'Booking confirmation' : 'Xác nhận yêu cầu'}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">{isEnglish ? 'Staff confirm seat availability and review your booking before issuing tickets.' : 'Nhân viên xác nhận chỗ và kiểm tra yêu cầu trước khi xuất vé.'}</p>
            </div>
            <div className="rounded-2xl border border-[#e5e0dc] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.035]">
              <ShieldCheck size={19} className="text-[#c9a66b]" />
              <h2 className="mt-3 text-sm font-bold">{isEnglish ? 'QR bank transfer' : 'Chuyển khoản QR'}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">{isEnglish ? 'Staff verify the funds received before recording the transfer as paid.' : 'Nhân viên đối chiếu tiền thực nhận trước khi ghi nhận đã thanh toán.'}</p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#e5e0dc] bg-white p-5 shadow-[0_24px_80px_-40px_rgba(70,49,39,0.25)] sm:p-7 dark:border-white/10 dark:bg-[#171923] dark:shadow-[0_24px_80px_-40px_rgba(0,0,0,0.8)]">
          {confirmationCode ? (
            <div className="py-8 text-center">
              <CheckCircle2 size={48} className="mx-auto text-emerald-400" />
              <h2 className="mt-5 text-2xl font-bold">{isEnglish ? 'Booking request submitted' : 'Đã gửi yêu cầu đặt vé'}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                {isEnglish
                  ? `Your request for ${confirmationPassengerCount} passenger${confirmationPassengerCount === 1 ? '' : 's'} is awaiting staff confirmation. Reference:`
                  : `Yêu cầu cho ${confirmationPassengerCount} hành khách đang chờ nhân viên xác nhận chỗ. Mã yêu cầu:`}
              </p>
              <div className="mx-auto mt-5 flex w-fit flex-wrap items-center justify-center gap-2">
                <p className="rounded-xl border border-[#d8754e]/30 bg-[#d8754e]/10 px-5 py-3 font-mono text-lg font-bold tracking-widest text-[#f0a184]">
                  {confirmationCode}
                </p>
                <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold dark:bg-white/[0.07]">
                  {confirmationPassengerCount === 1
                    ? (isEnglish ? 'Individual (1 passenger)' : 'Khách lẻ (1 hành khách)')
                    : (isEnglish ? `Group booking (${confirmationPassengerCount} passengers)` : `Đặt nhóm (${confirmationPassengerCount} hành khách)`)}
                </span>
              </div>
              <button type="button" onClick={() => { setConfirmationCode(''); setHasSearched(false); setSearch(blankSearch()); setDefaultTicketClass('Pho thong') }} className="mt-7 text-sm font-semibold text-[#e79070] hover:text-[#f5b397]">
                {isEnglish ? 'Search another flight' : 'Tìm chuyến khác'}
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a75a3d] dark:text-[#d49a7d]">{isEnglish ? 'One way · Up to 9 passengers' : 'Đặt một chiều · Tối đa 9 hành khách'}</p>
                <h2 className="mt-2 text-2xl font-bold">{isEnglish ? 'Find a flight' : 'Tìm chuyến bay'}</h2>
              </div>
              {error && <div role="alert" className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200">{error}</div>}

              <form onSubmit={submitSearch} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#11131d]/60">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'From' : 'Điểm đi'}
                    <select required value={search.origin} onChange={(event) => setSearch((current) => ({ ...current, origin: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100">
                      <option value="">{isEnglish ? 'Select origin airport' : 'Chọn sân bay đi'}</option>
                      {domesticAirports.map((airport) => <option key={airport.code} value={airport.code}>{airportLabel(airport, isEnglish)}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'To' : 'Điểm đến'}
                    <select required value={search.destination} onChange={(event) => setSearch((current) => ({ ...current, destination: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100">
                      <option value="">{isEnglish ? 'Select destination airport' : 'Chọn sân bay đến'}</option>
                      {domesticAirports.map((airport) => <option key={airport.code} value={airport.code}>{airportLabel(airport, isEnglish)}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    {isEnglish ? 'Departure date' : 'Ngày khởi hành'}
                    <input required type="date" min={today()} value={search.departureDate} onChange={(event) => setSearch((current) => ({ ...current, departureDate: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-white/10 dark:bg-[#171923] dark:text-white" />
                  </label>
                </div>
                <button type="submit" disabled={isLoading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#bd5b3b] via-[#d8754e] to-[#c97954] px-5 text-sm font-bold text-white shadow-lg shadow-[#bd5b3b]/15 transition hover:brightness-110 disabled:opacity-50">
                  {isLoading ? (isEnglish ? 'Loading flights...' : 'Đang tải lịch bay...') : (isEnglish ? 'Find flights' : 'Tìm chuyến bay')} <ArrowRight size={17} />
                </button>
              </form>

              <section className="mt-6 space-y-3" aria-label={isEnglish ? 'Available flights' : 'Chuyến bay đang mở bán'}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold">
                    {hasSearched && matchingFlights.length > 0
                      ? (isEnglish ? 'Matching flights' : 'Chuyến bay phù hợp')
                      : (isEnglish ? 'Available flight suggestions' : 'Gợi ý chuyến bay đang mở bán')}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {hasSearched && matchingFlights.length > 0
                      ? (isEnglish ? `${matchingFlights.length} results` : `${matchingFlights.length} kết quả`)
                      : (isEnglish ? `${displayedFlights.length} flights` : `${displayedFlights.length} chuyến`)}
                  </span>
                </div>
                {hasSearched && matchingFlights.length === 0 && (
                  <p className="rounded-xl border border-amber-400/30 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
                    {isEnglish
                      ? 'No flights match your search. You can browse the available flights below.'
                      : 'Chưa có chuyến phù hợp với tiêu chí đã chọn. Bạn có thể xem các chuyến đang mở bán bên dưới.'}
                  </p>
                )}
                {isLoading ? (
                  <p role="status" className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">{isEnglish ? 'Loading flights...' : 'Đang tải chuyến bay...'}</p>
                ) : displayedFlights.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">{isEnglish ? 'No upcoming flights with available seats.' : 'Hiện chưa có chuyến bay tương lai còn chỗ.'}</p>
                ) : (
                  <div className="max-h-[38rem] space-y-3 overflow-y-auto pr-1">
                    {displayedFlights.map((flight) => {
                      const capacity = effectiveSeatCapacity(flight.so_ghe_may_bay ?? flight.suc_chua)
                      const remaining = Math.max(0, capacity - flight.so_ve_da_dat)
                      const isSelected = form.ma_chuyenbay === flight.ma_chuyenbay
                      const bookingOpen = isFlightBookingOpen(flight, clockNow)
                      const discounted = hasLastMinuteDiscount(flight, clockNow)
                      const cachedAvailability = fareAvailability[flight.ma_chuyenbay]
                      const classAvailability = flight.so_ghe_theo_hang
                        ?? (cachedAvailability?.status === 'ready' ? cachedAvailability.seats : undefined)
                      const isCheckingFareAvailability = !classAvailability
                        && (!cachedAvailability || cachedAvailability.status === 'loading')
                      const fareAvailabilityError = cachedAvailability?.status === 'error'
                      return (
                        <article key={flight.ma_chuyenbay} className={`rounded-2xl border p-4 transition ${isSelected ? 'border-[#d8754e]/70 bg-[#d8754e]/10' : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.025]'}`}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs text-slate-500 dark:text-slate-400">{flight.hang_hang_khong} · {flight.ma_chuyenbay}</p>
                              <span className="mt-2 inline-flex rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                                {flightDisplayStatusLabel(flight.trang_thai_lich, flight.gio_khoihanh, isEnglish, clockNow)}
                              </span>
                              <p className="mt-2 font-semibold">{flightAirportLabel(flight.diem_di, isEnglish)} <ArrowRight size={14} className="mx-1 inline text-[#e79070]" /> {flightAirportLabel(flight.diem_den, isEnglish)}</p>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatFlightDate(flight.gio_khoihanh, isEnglish)} – {formatFlightDate(flight.gio_hacanh, isEnglish)}</p>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{isEnglish ? `${remaining} seats left` : `${remaining} chỗ còn lại`}</p>
                          </div>
                          {discounted && (
                            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-800 dark:bg-orange-400/10 dark:text-orange-200">
                              <Tag size={12} />
                              {isEnglish ? 'Last-minute offer (under 2 hours)' : 'Ưu đãi sát giờ bay (còn dưới 2 giờ)'}
                            </p>
                          )}
                          {!bookingOpen && (
                            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
                              {isEnglish ? 'Booking closes 30 minutes before departure.' : 'Đã ngừng nhận đặt vé vì chuyến bay còn 30 phút hoặc ít hơn.'}
                            </p>
                          )}
                          <div className="mt-4 grid gap-2 sm:grid-cols-3">
                              {SEAT_CLASS_ORDER.map((ticketClass) => {
                                const classRemaining = classAvailability?.[ticketClass] ?? 0
                                const canBook = !isCheckingFareAvailability
                                  && !fareAvailabilityError
                                  && bookingOpen
                                  && classRemaining > 0
                                const isFareSelected = isSelected && defaultTicketClass === ticketClass
                                return (
                                  <div key={ticketClass} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#11131d]/70">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-xs font-semibold">{ticketClassLabel(ticketClass, isEnglish)}</p>
                                      {discounted && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800 dark:bg-orange-400/10 dark:text-orange-200">
                                          <Tag size={10} /> -{flight.discount_percent}%
                                        </span>
                                      )}
                                    </div>
                                    {discounted && (
                                      <p className="mt-1 text-xs text-slate-400 line-through">
                                        {formatPrice(flight.original_prices[ticketClass], isEnglish)}
                                      </p>
                                    )}
                                    <p className="mt-1 text-sm font-bold text-[#f0a184]">{formatPrice(fareForFlight(flight, ticketClass), isEnglish)}</p>
                                    <p className="mt-1 text-[11px] text-slate-500">
                                      {isCheckingFareAvailability
                                        ? (isEnglish ? 'Checking seats...' : 'Đang kiểm tra ghế...')
                                        : fareAvailabilityError
                                          ? (isEnglish ? 'Could not check seats' : 'Không kiểm tra được ghế')
                                          : (isEnglish ? `${classRemaining} seats available` : `${classRemaining} ghế còn trống`)}
                                    </p>
                                    <button
                                      type="button"
                                      disabled={isCheckingFareAvailability || Boolean(fareAvailabilityError) || !canBook}
                                      onClick={(event) => selectFlight(flight, ticketClass, remaining, event.currentTarget)}
                                      className={`mt-3 h-9 w-full rounded-lg bg-[#bd5b3b] text-xs font-bold text-white shadow-sm transition hover:bg-[#a84e33] disabled:cursor-not-allowed disabled:opacity-40 ${isFareSelected ? 'ring-2 ring-[#c9a66b]/60' : ''}`}
                                    >
                                      {isCheckingFareAvailability
                                        ? (isEnglish ? 'Checking...' : 'Đang kiểm tra')
                                        : fareAvailabilityError
                                          ? (isEnglish ? 'Unavailable' : 'Không tải được')
                                          : !canBook
                                            ? !bookingOpen
                                              ? (isEnglish ? 'Booking closed' : 'Ngừng nhận đặt vé')
                                              : (isEnglish ? 'Sold out' : 'Không đủ chỗ')
                                            : isFareSelected
                                              ? (isEnglish ? 'Selected' : 'Đã chọn')
                                              : (isEnglish ? 'Book now' : 'Mua ngay')}
                                    </button>
                                  </div>
                                )
                              })}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
                <p className="text-[11px] leading-5 text-slate-500">{isEnglish ? 'Staff will confirm seat availability and the final fare before issuing tickets.' : 'Nhân viên sẽ xác nhận chỗ và giá cuối cùng trước khi xuất vé.'}</p>
              </section>

              {selectedFlight && (
                <section ref={selectedFlightSection} tabIndex={-1} className="mt-6 scroll-mt-4 border-t border-slate-200 pt-6 outline-none dark:border-white/10">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a75a3d] dark:text-[#d49a7d]">{isEnglish ? 'Selected flight' : 'Chuyến đã chọn'}</p>
                      <h3 className="mt-1 font-bold">{flightAirportLabel(selectedFlight.diem_di, isEnglish)} <ArrowRight size={14} className="mx-1 inline text-[#e79070]" /> {flightAirportLabel(selectedFlight.diem_den, isEnglish)}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selectedFlight.ma_chuyenbay} · {formatFlightDate(selectedFlight.gio_khoihanh, isEnglish)}</p>
                    </div>
                    <button type="button" onClick={() => { setForm((current) => ({ ...current, ma_chuyenbay: '' })); setStep('seat') }} className="text-xs font-semibold text-[#e79070] hover:text-[#f5b397]">
                      {isEnglish ? 'Change flight' : 'Đổi chuyến'}
                    </button>
                  </div>

                  <div className="mb-5 grid grid-cols-2 gap-2" aria-label={isEnglish ? 'Booking progress' : 'Tiến trình đặt vé'}>
                    <div className={`rounded-lg border px-3 py-2 text-center text-xs font-semibold ${step === 'seat' ? 'border-[#d8754e]/60 bg-[#d8754e]/15 text-[#a95034] dark:text-[#f0a184]' : 'border-emerald-500/30 text-emerald-700 dark:text-emerald-300'}`}>{isEnglish ? `1. Select seats (${form.passengers.length})` : form.passengers.length === 1 ? '1. Chọn ghế cho hành khách' : `1. Chọn ghế cho nhóm ${form.passengers.length} hành khách`}</div>
                    <div className={`rounded-lg border px-3 py-2 text-center text-xs font-semibold ${step === 'passenger' ? 'border-[#d8754e]/60 bg-[#d8754e]/15 text-[#a95034] dark:text-[#f0a184]' : 'border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-500'}`}>{isEnglish ? '2. Passenger details' : '2. Thông tin hành khách'}</div>
                  </div>

                  {step === 'seat' && (
                    <section className="space-y-4" aria-label={isEnglish ? 'Select seats for each passenger' : 'Chọn ghế cho từng hành khách'}>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {allSeatsSelected
                          ? (isEnglish ? `Seats selected: ${form.passengers.map((passenger) => passenger.ghe_uu_tien).join(', ')}` : `Đã chọn ghế: ${form.passengers.map((passenger) => passenger.ghe_uu_tien).join(', ')}`)
                          : (isEnglish ? 'Open the seat map to choose seats for each passenger.' : 'Mở sơ đồ để chọn ghế cho từng hành khách.')}
                      </p>
                      <button
                        type="button"
                        onClick={(event) => openSeatDialog(event.currentTarget)}
                        className="h-11 w-full rounded-xl bg-gradient-to-r from-[#bd5b3b] to-[#d8754e] text-sm font-bold text-white"
                      >
                        {allSeatsSelected
                          ? (isEnglish ? 'Change seats' : 'Đổi ghế')
                          : (isEnglish ? 'Open seat map' : 'Mở sơ đồ chọn ghế')}
                      </button>
                      {allSeatsSelected && (
                        <button type="button" onClick={continueToPassengerDetails} className="h-11 w-full rounded-xl border border-slate-300 text-sm font-bold dark:border-white/15">
                          {isEnglish ? 'Continue to passenger details' : 'Tiếp tục nhập thông tin'}
                        </button>
                      )}
                    </section>
                  )}

                  {step === 'passenger' && (
                    <form onSubmit={submitCheckout} className="space-y-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold">{isEnglish ? 'Contact and passenger details' : 'Thông tin liên hệ và hành khách'}</h3>
                        <button type="button" disabled={isSubmitting} onClick={(event) => { setStep('seat'); openSeatDialog(event.currentTarget) }} className="inline-flex items-center gap-1 text-xs font-semibold text-[#e79070] disabled:opacity-50">
                          <ArrowLeft size={14} /> {isEnglish ? 'Edit seats' : 'Sửa ghế'}
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-sm font-medium">
                          {isEnglish ? 'Contact phone number' : 'Số điện thoại liên hệ'}
                          <input disabled={isSubmitting} maxLength={20} autoComplete="tel" type="tel" value={form.so_dien_thoai} onChange={(event) => setForm((current) => ({ ...current, so_dien_thoai: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#11131d] dark:text-slate-100" />
                        </label>
                        <label className="block text-sm font-medium">
                          {isEnglish ? 'Contact email' : 'Email liên hệ'}
                          <input disabled={isSubmitting} maxLength={100} autoComplete="email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#11131d] dark:text-slate-100" />
                        </label>
                      </div>
                      <p className="-mt-3 text-xs text-slate-500">{isEnglish ? 'Provide at least a phone number or contact email.' : 'Cần cung cấp ít nhất số điện thoại hoặc email liên hệ.'}</p>

                      <div className="space-y-3">
                        {form.passengers.map((passenger, index) => (
                          <fieldset key={index} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-white/10 dark:bg-[#11131d]/50">
                            <legend className="px-2 text-sm font-bold">{isEnglish ? `Passenger ${index + 1} · Seat ${passenger.ghe_uu_tien}` : `Hành khách ${index + 1} · Ghế ${passenger.ghe_uu_tien}`}</legend>
                            <label className="block text-sm font-medium sm:col-span-2">
                              {isEnglish ? 'Full name as shown on ID' : 'Họ và tên trên giấy tờ'}
                              <input disabled={isSubmitting} required maxLength={100} autoComplete="name" value={passenger.ho_ten} onChange={(event) => updatePassenger(index, { ho_ten: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100" />
                            </label>
                            <label className="block text-sm font-medium">
                              {isEnglish ? 'Date of birth' : 'Ngày sinh'}
                              <input disabled={isSubmitting} required type="date" max={today()} value={passenger.ngay_sinh} onChange={(event) => updatePassenger(index, { ngay_sinh: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100" />
                            </label>
                            <label className="block text-sm font-medium">
                              {isEnglish ? 'Gender' : 'Giới tính'}
                              <select disabled={isSubmitting} required value={passenger.gioi_tinh} onChange={(event) => updatePassenger(index, { gioi_tinh: event.target.value as BookingPassenger['gioi_tinh'] })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 disabled:opacity-50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100">
                                <option value="Nam">{isEnglish ? 'Male' : 'Nam'}</option>
                                <option value="Nu">{isEnglish ? 'Female' : 'Nữ'}</option>
                                <option value="Khac">{isEnglish ? 'Other' : 'Khác'}</option>
                              </select>
                            </label>
                            <label className="block text-sm font-medium">
                              {isEnglish ? 'Document type' : 'Loại giấy tờ'}
                              <input readOnly value={isEnglish ? 'National ID (CCCD)' : 'CCCD'} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-slate-700 dark:border-white/10 dark:bg-[#171923] dark:text-slate-300" />
                            </label>
                            <label className="block text-sm font-medium">
                              {isEnglish ? 'National ID number' : 'Số CCCD'}
                              <input disabled={isSubmitting} required maxLength={30} autoComplete="off" value={passenger.cccd_passport} onChange={(event) => updatePassenger(index, { cccd_passport: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100" />
                            </label>
                            <label className="block text-sm font-medium">
                              {isEnglish ? 'Nationality' : 'Quốc tịch'}
                              <input disabled={isSubmitting} required maxLength={80} autoComplete="country-name" value={passenger.quoc_tich} onChange={(event) => updatePassenger(index, { quoc_tich: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-[#d8754e]/70 disabled:opacity-50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100" />
                            </label>
                            <p className="text-xs text-slate-500 sm:col-span-2 dark:text-slate-400">
                              {ticketClassLabel(passenger.ticketClass, isEnglish)} · {formatPrice(fareForFlight(selectedFlight, passenger.ticketClass), isEnglish)} {isEnglish ? 'estimated' : 'tạm tính'}
                            </p>
                          </fieldset>
                        ))}
                      </div>
                      {customerAccount && (
                        <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
                          <input type="checkbox" checked={savePassengerProfiles} onChange={(event) => setSavePassengerProfiles(event.target.checked)} className="mt-1 accent-[#bd5b3b]" />
                          <span>{isEnglish
                            ? 'Save/update passenger 1 as my personal profile for future bookings.'
                            : 'Lưu/cập nhật hành khách 1 làm hồ sơ cá nhân để dùng cho lần đặt vé sau.'}</span>
                        </label>
                      )}

                      <label className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                        Website
                        <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => setForm((current) => ({ ...current, website: event.target.value }))} />
                      </label>
                      <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#11131d]/50">
                        <legend className="px-2 text-sm font-bold">{isEnglish ? 'Online payment' : 'Thanh toán trực tuyến'}</legend>
                        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-white/[0.06]">
                          <button type="button" disabled={isSubmitting} aria-pressed={paymentOption === 'qr'} onClick={() => { setPaymentOption('qr'); setPaymentCheckStatus('idle') }} className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${paymentOption === 'qr' ? 'bg-white text-[#a95034] shadow-sm dark:bg-white/10 dark:text-[#f0a184]' : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/[0.05]'}`}>
                            {isEnglish ? 'Scan QR' : 'Quét QR'}
                          </button>
                          <button type="button" disabled={isSubmitting} aria-pressed={paymentOption === 'transfer'} onClick={() => { setPaymentOption('transfer'); setPaymentCheckStatus('idle') }} className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${paymentOption === 'transfer' ? 'bg-white text-[#a95034] shadow-sm dark:bg-white/10 dark:text-[#f0a184]' : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/[0.05]'}`}>
                            {isEnglish ? 'Bank transfer' : 'Chuyển khoản'}
                          </button>
                        </div>
                        {paymentOption === 'qr' ? (
                          <img src="/payment-qr.png" alt={isEnglish ? 'Bank transfer QR code' : 'Mã QR nhận chuyển khoản'} className="mx-auto block w-full max-w-[320px] rounded-lg bg-white object-contain" />
                        ) : (
                          <dl className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-50">
                            <div className="flex justify-between gap-3"><dt>{isEnglish ? 'Bank' : 'Ngân hàng'}</dt><dd className="font-semibold">MB Bank</dd></div>
                            <div className="flex justify-between gap-3"><dt>{isEnglish ? 'Account number' : 'Số tài khoản'}</dt><dd className="font-mono font-semibold">0328804695</dd></div>
                            <div className="flex justify-between gap-3"><dt>{isEnglish ? 'Account holder' : 'Chủ tài khoản'}</dt><dd className="font-semibold">Nguyễn Tuấn Tú</dd></div>
                            <div className="flex justify-between gap-3"><dt>{isEnglish ? 'Amount to transfer' : 'Số tiền cần chuyển'}</dt><dd className="font-semibold">{formatPrice(estimatedTotal, isEnglish)}</dd></div>
                            <div>
                              <dt>{isEnglish ? 'Transfer description' : 'Nội dung chuyển khoản'}</dt>
                              <dd className="mt-1 break-words font-mono font-semibold">{FIXED_TRANSFER_DESCRIPTION}</dd>
                            </div>
                          </dl>
                        )}
                        {hasLastMinuteDiscount(selectedFlight, clockNow) && (
                          <p className="text-right text-xs font-semibold text-orange-700 dark:text-orange-300">
                            {isEnglish ? 'Last-minute offer -20% applied.' : 'Đã áp dụng ưu đãi giờ chót -20%.'}
                          </p>
                        )}
                        <p className="text-right text-sm font-semibold">
                          {isEnglish ? 'Estimated total:' : 'Tổng tiền tạm tính:'} <span className="text-[#a95034] dark:text-[#f0a184]">{formatPrice(estimatedTotal, isEnglish)}</span>
                        </p>
                      </fieldset>
                      <button
                        type="button"
                        disabled={isSubmitting || paymentCheckStatus === 'checking'}
                        onClick={() => setPaymentCheckStatus('checking')}
                        className="flex h-11 w-full items-center justify-center rounded-xl border border-emerald-500/60 bg-emerald-50 px-5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-400/30 dark:bg-emerald-400/[0.08] dark:text-emerald-200 dark:hover:bg-emerald-400/[0.14]"
                      >
                        {paymentCheckStatus === 'checking'
                          ? (isEnglish ? 'Checking payment...' : 'Đang kiểm tra thanh toán...')
                          : (isEnglish ? 'Check payment' : 'Kiểm tra thanh toán')}
                      </button>
                      {paymentCheckStatus === 'success' && (
                        <div role="status" aria-live="polite" className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/[0.08] dark:text-emerald-100">
                          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <div>
                            <p className="font-bold">{isEnglish ? 'Payment successful' : 'Thanh toán thành công'}</p>
                          </div>
                        </div>
                      )}
                      <button type="submit" disabled={isSubmitting || isBookingCoolingDown || !allSeatsSelected || !form.passengers.every((passenger) => passenger.ho_ten.trim() && passenger.cccd_passport.trim() && passenger.ngay_sinh && passenger.quoc_tich.trim()) || (!form.so_dien_thoai.trim() && !form.email.trim()) || Boolean(seatMapError)} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#bd5b3b] via-[#d8754e] to-[#c97954] px-5 text-sm font-bold text-white shadow-lg shadow-[#bd5b3b]/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                        {isSubmitting
                          ? (isEnglish ? 'Submitting...' : 'Đang gửi yêu cầu...')
                          : isBookingCoolingDown
                            ? (isEnglish ? 'Please wait...' : 'Vui lòng đợi...')
                            : (isEnglish ? 'Submit booking request' : 'Yêu cầu đặt vé')} {!isSubmitting && !isBookingCoolingDown && <ArrowRight size={17} />}
                      </button>
                      <p className="text-center text-[11px] leading-5 text-slate-500">{isEnglish ? 'Each passenger has a separate fare and preferred seat under one request code. Staff confirm fares and seats before ticket issuance.' : 'Mỗi hành khách có yêu cầu và ghế ưu tiên riêng, dùng chung một mã yêu cầu. Nhân viên xác nhận giá và chỗ trước khi xuất vé.'}</p>
                    </form>
                  )}
                </section>
              )}
            </>
          )}
        </section>
      </main>
      {isSeatDialogOpen && selectedFlight && (
        <>
          <div aria-hidden="true" onClick={closeSeatDialog} className="fixed inset-0 z-[59] bg-slate-950/70 backdrop-blur-sm" />
          <section
            ref={seatDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="seat-selection-title"
            className="fixed inset-2 z-[60] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#171923] dark:text-slate-100 sm:inset-4 lg:inset-8"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10 sm:px-6">
              <div className="min-w-0">
                <h2 id="seat-selection-title" className="truncate text-base font-bold sm:text-lg">
                  {isEnglish ? 'Choose your seats' : 'Chọn ghế ngồi'}
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {selectedFlight.ma_chuyenbay} · {flightAirportLabel(selectedFlight.diem_di, isEnglish)} <ArrowRight size={12} className="mx-1 inline" /> {flightAirportLabel(selectedFlight.diem_den, isEnglish)}
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={closeSeatDialog}
                aria-label={isEnglish ? 'Close seat selection' : 'Đóng cửa sổ chọn ghế'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-5">
              <label className="block max-w-sm text-sm font-medium">
                {isEnglish ? 'Passengers in this booking' : 'Số hành khách trong lượt đặt vé'}
                <select
                  value={passengerCount}
                  onChange={(event) => updateBookingPassengerCount(Number(event.target.value))}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-white/10 dark:bg-[#11131d] dark:text-slate-100"
                >
                  {Array.from({ length: Math.min(9, selectedFlightRemainingSeats) }, (_, index) => index + 1).map((count) => (
                    <option key={count} value={count}>{count} {isEnglish ? (count === 1 ? 'passenger' : 'passengers') : 'hành khách'}</option>
                  ))}
                </select>
              </label>
              <div>
                <h3 className="text-sm font-bold">{isEnglish ? 'Choose seats for each passenger' : 'Chọn ghế riêng cho từng hành khách'}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{isEnglish ? 'Choose a fare class for each passenger, then select an available seat in that class.' : 'Chọn hạng vé riêng cho từng hành khách, sau đó chọn ghế còn trống thuộc hạng đó.'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.passengers.map((passenger, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setActivePassengerIndex(index)}
                    aria-pressed={activePassengerIndex === index}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${activePassengerIndex === index ? 'border-[#d8754e]/60 bg-[#d8754e]/15 text-[#a95034] dark:text-[#f0a184]' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}
                  >
                    {isEnglish ? `Passenger ${index + 1}` : `Hành khách ${index + 1}`} · {ticketClassLabel(passenger.ticketClass, isEnglish)}{passenger.ghe_uu_tien ? ` · ${passenger.ghe_uu_tien}` : ''}
                  </button>
                ))}
              </div>
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 dark:border-white/10 dark:bg-[#11131d]/60">
                {seatMapLoading ? (
                  <p role="status" className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{isEnglish ? 'Loading seat map...' : 'Đang tải sơ đồ ghế...'}</p>
                ) : seatMapError ? (
                  <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-400/10 dark:text-rose-200">{isEnglish ? 'Could not load seat map: ' : 'Không tải được sơ đồ ghế: '}{seatMapError}</p>
                ) : (
                  <SeatMap
                    capacity={seatMapCapacity}
                    reservations={seatReservationsForActivePassenger}
                    isEnglish={isEnglish}
                    selectedSeat={activePassenger?.ghe_uu_tien}
                    lockedTicketClass={activePassenger?.ticketClass}
                    selectedTicketClass={activePassenger?.ticketClass}
                    aircraftModel={selectedFlight.dong_may_bay}
                    onSelectTicketClass={(ticketClass) => updatePassenger(activePassengerIndex, {
                      ticketClass,
                      ghe_uu_tien: '',
                    })}
                    onSelectSeat={(seat) => updatePassenger(activePassengerIndex, { ghe_uu_tien: seat })}
                  />
                )}
              </div>
              {activePassenger && (
                <section aria-live="polite" className="rounded-2xl border border-slate-500 bg-slate-800 p-4 text-slate-100 shadow-sm">
                  <h4 className={`mb-3 text-sm font-bold ${
                    activePassenger.ticketClass === 'Thuong gia'
                      ? 'text-amber-300'
                      : activePassenger.ticketClass === 'Pho thong dac biet'
                        ? 'text-teal-300'
                        : 'text-sky-300'
                  }`}>
                    {isEnglish ? `${ticketClassLabel(activePassenger.ticketClass, true)} benefits` : `Quyền lợi ${ticketClassLabel(activePassenger.ticketClass, false)}`}
                  </h4>
                  <ul className="grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                    {SEAT_CLASS_BENEFITS[activePassenger.ticketClass][isEnglish ? 'en' : 'vi'].map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2">
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white/95 p-3 dark:border-white/10 dark:bg-[#171923]/95 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm font-semibold">
                {isEnglish ? 'Estimated total:' : 'Tổng tiền tạm tính:'} <span className="text-[#a95034] dark:text-[#f0a184]">{formatPrice(estimatedTotal, isEnglish)}</span>
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={closeSeatDialog} className="h-11 flex-1 rounded-xl border border-slate-300 px-4 text-sm font-semibold dark:border-white/15 sm:flex-none">
                  {isEnglish ? 'Close' : 'Đóng'}
                </button>
                <button
                  type="button"
                  disabled={!allSeatsSelected || seatMapLoading || Boolean(seatMapError)}
                  onClick={continueToPassengerDetails}
                  className="h-11 flex-1 rounded-xl bg-gradient-to-r from-[#bd5b3b] to-[#d8754e] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  {isEnglish ? 'Continue' : 'Tiếp tục'}
                </button>
              </div>
            </footer>
          </section>
        </>
      )}
      <footer className="border-t border-slate-200 px-5 py-5 text-center text-xs text-slate-500 dark:border-white/[0.07] dark:text-slate-500">
        {isEnglish ? '5AE Airport · Booking management and support' : '5AE Sân Bay · Hệ thống quản lý và hỗ trợ đặt chỗ'}
      </footer>
      <PublicBookingChatWidget isEnglish={isEnglish} />
    </div>
  )
}
