import type { TicketClass } from '../types'

export const MAX_FLIGHT_SEATS = 65535
const CONFIGURED_SEAT_CAPACITY = 247
const CONFIGURED_CABIN_SEAT_COUNTS = {
  business: 30,
  premiumEconomy: 161,
}

export const SEAT_CLASS_PRICES: Record<TicketClass, number> = {
  'Pho thong': 1_500_000,
  'Pho thong dac biet': 2_200_000,
  'Thuong gia': 4_500_000,
}

export const CHECKED_BAGGAGE_ALLOWANCE_KG: Record<TicketClass, number> = {
  'Pho thong': 10,
  'Pho thong dac biet': 20,
  'Thuong gia': 30,
}

export const SEAT_CLASS_ORDER: TicketClass[] = ['Thuong gia', 'Pho thong dac biet', 'Pho thong']

type FlightBookingWindow = {
  gio_khoihanh: string
  trang_thai_lich?: string
  trang_thai?: string
  is_booking_open?: boolean
}

function secondsUntilDeparture(flight: FlightBookingWindow, now: number): number {
  const departureValue = flight.gio_khoihanh.replace(' ', 'T')
  const departureTime = new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(departureValue) ? departureValue : `${departureValue}+07:00`,
  ).getTime()
  return (departureTime - now) / 1000
}

export function isFlightBookingOpen(flight: FlightBookingWindow | undefined, now = Date.now()): boolean {
  if (!flight?.is_booking_open) return false
  return secondsUntilDeparture(flight, now) > 1800
}

export function hasLastMinuteDiscount(flight: FlightBookingWindow | undefined, now = Date.now()): boolean {
  if (!flight) return false
  const status = flight.trang_thai_lich ?? flight.trang_thai
  const secondsUntil = secondsUntilDeparture(flight, now)
  return (status === 'Dung gio' || status === 'Hoan') && secondsUntil > 1800 && secondsUntil <= 7200
}

export type AircraftSeatLayout = {
  sections: number[]
  aisleAfter: number[]
  label: string
}

export type CabinSeatRow = {
  sections: number[]
  className: TicketClass
  seats: string[]
}

export function getCabinSeatRows(model: string | null | undefined, capacity: number): CabinSeatRow[] | null {
  void model
  if (capacity !== 247) return null

  const rows: CabinSeatRow[] = []
  let seatIndex = 0
  let rowNumber = 1

  for (let row = 0; row < 5; row += 1) {
    const seats = ['A', 'B', 'C', 'D', 'E', 'F'].map((letter) => `${rowNumber}${letter}`)
    rows.push({ sections: [2, 2, 2], className: 'Thuong gia', seats })
    seatIndex += seats.length
    rowNumber += 1
  }

  for (let row = 0; row < 23; row += 1) {
    const seats = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((letter) => `${rowNumber}${letter}`)
    rows.push({ sections: [4, 3], className: 'Pho thong dac biet', seats })
    seatIndex += seats.length
    rowNumber += 1
  }

  for (let row = 0; row < 8; row += 1) {
    const seats = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((letter) => `${rowNumber}${letter}`)
    rows.push({ sections: [4, 3], className: 'Pho thong', seats })
    seatIndex += seats.length
    rowNumber += 1
  }

  return rows
}

export function getAircraftSeatLayout(model: string | null | undefined, capacity: number): AircraftSeatLayout {
  void model
  void capacity
  return { sections: [3, 4, 3], aisleAfter: [3, 7], label: '3–4–3' }
}

export const SEAT_CLASS_BENEFITS: Record<TicketClass, { vi: string[]; en: string[] }> = {
  'Thuong gia': {
    vi: [
      'Hành lý xách tay 14 kg',
      `Ký gửi miễn phí ${CHECKED_BAGGAGE_ALLOWANCE_KG['Thuong gia']} kg`,
      'Suất ăn cao cấp',
      'Ưu tiên lên máy bay',
      'Check-in ưu tiên',
      'Phòng chờ VIP',
      'Đổi vé linh hoạt theo chính sách',
    ],
    en: [
      '14 kg carry-on baggage',
      `${CHECKED_BAGGAGE_ALLOWANCE_KG['Thuong gia']} kg checked baggage included`,
      'Premium meal',
      'Priority boarding',
      'Priority check-in',
      'VIP lounge',
      'Flexible ticket changes',
    ],
  },
  'Pho thong dac biet': {
    vi: [
      `Ký gửi miễn phí ${CHECKED_BAGGAGE_ALLOWANCE_KG['Pho thong dac biet']} kg`,
      'Ưu tiên lên máy bay',
      'Suất ăn đặc biệt',
      'Phòng chờ VIP',
      'Đổi vé linh hoạt theo chính sách hãng',
    ],
    en: [
      `${CHECKED_BAGGAGE_ALLOWANCE_KG['Pho thong dac biet']} kg checked baggage included`,
      'Priority boarding',
      'Special meal',
      'VIP lounge',
      'Flexible ticket changes subject to airline policy',
    ],
  },
  'Pho thong': {
    vi: [
      `Ký gửi miễn phí ${CHECKED_BAGGAGE_ALLOWANCE_KG['Pho thong']} kg`,
      'Suất ăn theo hãng',
      'Đổi vé theo chính sách hãng',
    ],
    en: [
      `${CHECKED_BAGGAGE_ALLOWANCE_KG['Pho thong']} kg checked baggage included`,
      'Airline meal service',
      'Ticket changes subject to airline policy',
    ],
  },
}

export function effectiveSeatCapacity(capacity: number | null | undefined): number {
  if (capacity === null || capacity === undefined) return 0
  return Math.min(MAX_FLIGHT_SEATS, Math.max(0, Math.floor(capacity)))
}

export function getSeatIndex(seat: string, capacity: number): number | null {
  const match = seat.trim().toUpperCase().match(/^0*([1-9][0-9]*)([A-J])$/)
  if (!match) return null
  const row = Number(match[1])
  const column = match[2].charCodeAt(0) - 65
  const seatCapacity = effectiveSeatCapacity(capacity)
  let index: number

  if (seatCapacity === CONFIGURED_SEAT_CAPACITY) {
    if (row <= 5 && column < 6) {
      index = (row - 1) * 6 + column
    } else if (row <= 28 && row > 5 && column < 7) {
      index = CONFIGURED_CABIN_SEAT_COUNTS.business + (row - 6) * 7 + column
    } else if (row <= 36 && row > 28 && column < 7) {
      index = CONFIGURED_CABIN_SEAT_COUNTS.business
        + CONFIGURED_CABIN_SEAT_COUNTS.premiumEconomy
        + (row - 29) * 7
        + column
    } else {
      return null
    }
  } else {
    if (column >= 10) return null
    index = (row - 1) * 10 + column
  }

  return index < seatCapacity ? index : null
}

export function getSeatClass(seat: string, capacity: number): TicketClass | null {
  const seatIndex = getSeatIndex(seat, capacity)
  if (seatIndex === null) return null

  const seatCapacity = effectiveSeatCapacity(capacity)
  const businessSeats = seatCapacity === CONFIGURED_SEAT_CAPACITY
    ? CONFIGURED_CABIN_SEAT_COUNTS.business
    : Math.min(seatCapacity, Math.max(1, Math.round(
      seatCapacity * CONFIGURED_CABIN_SEAT_COUNTS.business / CONFIGURED_SEAT_CAPACITY,
    )))
  const premiumEconomySeats = seatCapacity === CONFIGURED_SEAT_CAPACITY
    ? CONFIGURED_CABIN_SEAT_COUNTS.premiumEconomy
    : Math.min(
      seatCapacity - businessSeats,
      seatCapacity > 1
        ? Math.max(1, Math.round(
          seatCapacity * CONFIGURED_CABIN_SEAT_COUNTS.premiumEconomy / CONFIGURED_SEAT_CAPACITY,
        ))
        : 0,
    )

  if (seatIndex < businessSeats) return 'Thuong gia'
  if (seatIndex < businessSeats + premiumEconomySeats) return 'Pho thong dac biet'
  return 'Pho thong'
}

export function seatClassAvailability(
  capacity: number,
  occupiedSeats: Set<string>,
): Record<TicketClass, number> {
  const available: Record<TicketClass, number> = {
    'Pho thong': 0,
    'Pho thong dac biet': 0,
    'Thuong gia': 0,
  }
  const seatCapacity = effectiveSeatCapacity(capacity)
  const occupied = new Set(
    Array.from(occupiedSeats, (seat) => seat.trim().toUpperCase().replace(/^0+(?=[1-9])/, '')),
  )
  const cabinRows = getCabinSeatRows(null, seatCapacity)
  if (cabinRows) {
    for (const row of cabinRows) {
      for (const seat of row.seats) {
        if (!occupied.has(seat)) available[row.className] += 1
      }
    }
    return available
  }

  const layout = getAircraftSeatLayout(null, seatCapacity)
  const columnsPerRow = layout.sections.reduce((total, section) => total + section, 0)
  for (let index = 0; index < seatCapacity; index += 1) {
    const row = Math.floor(index / columnsPerRow) + 1
    const column = index % columnsPerRow
    const seat = `${row}${String.fromCharCode(65 + column)}`
    const ticketClass = getSeatClass(seat, seatCapacity)
    if (ticketClass && !occupied.has(seat)) available[ticketClass] += 1
  }
  return available
}
