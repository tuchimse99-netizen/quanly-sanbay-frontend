import { Armchair } from 'lucide-react'
import { effectiveSeatCapacity, getAircraftSeatLayout, getCabinSeatRows, getSeatClass, SEAT_CLASS_ORDER, SEAT_CLASS_PRICES } from '../../lib/seatConfiguration'
import type { TicketClass, TicketStatus } from '../../types'

export interface SeatReservation {
  so_ghe: string
  trang_thai: TicketStatus | 'Dang giu cho'
  hang_ve?: TicketClass
}

interface SeatMapProps {
  capacity: number
  reservations: SeatReservation[]
  isEnglish: boolean
  selectedSeat?: string
  excludedTicketSeat?: string
  lockedTicketClass?: TicketClass
  selectedTicketClass?: TicketClass
  aircraftModel?: string | null
  onSelectSeat?: (seat: string) => void
  onSelectTicketClass?: (ticketClass: TicketClass) => void
}

export function normalizeSeatNumber(value: string): string {
  const match = value.trim().toUpperCase().match(/^0*([1-9][0-9]*)([A-J])$/)
  return match ? `${Number(match[1])}${match[2]}` : value.trim().toUpperCase()
}

const classNames: Record<TicketClass, { vi: string; en: string }> = {
  'Pho thong': { vi: 'Phổ thông', en: 'Economy' },
  'Pho thong dac biet': { vi: 'Phổ thông đặc biệt', en: 'Premium economy' },
  'Thuong gia': { vi: 'Thương gia', en: 'Business' },
}

const availableSeatStyles: Record<TicketClass, string> = {
  'Pho thong': 'border-sky-500/60 bg-sky-100 text-sky-900 hover:bg-sky-200 dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-100 dark:hover:bg-sky-500/40',
  'Pho thong dac biet': 'border-teal-600/60 bg-teal-100 text-teal-900 hover:bg-teal-200 dark:border-teal-400/50 dark:bg-teal-500/25 dark:text-teal-100 dark:hover:bg-teal-500/40',
  'Thuong gia': 'border-amber-600/60 bg-amber-100 text-amber-950 hover:bg-amber-200 dark:border-amber-400/50 dark:bg-amber-500/30 dark:text-amber-100 dark:hover:bg-amber-500/45',
}

const classBands: Record<TicketClass, string> = {
  'Thuong gia': 'border-amber-500/20 bg-amber-500/[0.04]',
  'Pho thong dac biet': 'border-teal-500/20 bg-teal-500/[0.035]',
  'Pho thong': 'border-sky-500/15 bg-sky-500/[0.025]',
}

function formatPrice(value: number, isEnglish: boolean): string {
  return new Intl.NumberFormat(isEnglish ? 'en-US' : 'vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)
}

export function SeatMap({
  capacity,
  reservations,
  isEnglish,
  selectedSeat,
  excludedTicketSeat,
  lockedTicketClass,
  selectedTicketClass,
  aircraftModel,
  onSelectSeat,
  onSelectTicketClass,
}: SeatMapProps) {
  const seatCapacity = effectiveSeatCapacity(capacity)
  const seatLayout = getAircraftSeatLayout(aircraftModel, seatCapacity)
  const columnsPerRow = seatLayout.sections.reduce((total, section) => total + section, 0)
  const cabinSeatRows = getCabinSeatRows(aircraftModel, seatCapacity)
  const rows = cabinSeatRows
    ? cabinSeatRows.map((row) => row.seats)
    : Array.from({ length: Math.ceil(seatCapacity / columnsPerRow) }, (_, rowIndex) =>
        Array.from(
          { length: Math.min(columnsPerRow, seatCapacity - rowIndex * columnsPerRow) },
          (_, columnIndex) => `${rowIndex + 1}${String.fromCharCode(65 + columnIndex)}`,
        ),
      )
  const excludedSeat = excludedTicketSeat ? normalizeSeatNumber(excludedTicketSeat) : null
  const occupiedBySeat = new Map<string, SeatReservation>()

  for (const ticket of reservations) {
    if (ticket.trang_thai === 'Da huy') continue
    const seat = normalizeSeatNumber(ticket.so_ghe)
    if (seat !== excludedSeat && !occupiedBySeat.has(seat)) occupiedBySeat.set(seat, ticket)
  }

  const occupiedSeats = rows.flat().filter((seat) => occupiedBySeat.has(seat))
  const heldSeatCount = occupiedSeats.filter(
    (seat) => occupiedBySeat.get(seat)?.trang_thai === 'Dang giu cho',
  ).length
  const bookedSeatCount = occupiedSeats.length - heldSeatCount
  const availableSeatCount = seatCapacity - occupiedSeats.length
  const availableByClass: Record<TicketClass, number> = {
    'Pho thong': 0,
    'Pho thong dac biet': 0,
    'Thuong gia': 0,
  }
  for (const seat of rows.flat()) {
    const ticketClass = getSeatClass(seat, seatCapacity)
    if (ticketClass && !occupiedBySeat.has(seat)) availableByClass[ticketClass] += 1
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3">
        {SEAT_CLASS_ORDER.map((ticketClass) => {
          const isSelected = selectedTicketClass === ticketClass
          const isUnavailable = availableByClass[ticketClass] === 0
          const className = `w-full rounded-xl border p-3 text-left transition ${classBands[ticketClass]} ${
            isSelected ? 'ring-2 ring-indigo-500 dark:ring-indigo-400' : ''
          } ${
            onSelectTicketClass
              ? isUnavailable
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-pointer hover:brightness-95 dark:hover:brightness-110'
              : ''
          }`
          const content = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <span className={`h-3 w-3 rounded-sm border ${availableSeatStyles[ticketClass].split(' ').slice(0, 2).join(' ')}`} />
                  {classNames[ticketClass][isEnglish ? 'en' : 'vi']}
                </span>
                <span className="text-[11px] text-slate-500">
                  {availableByClass[ticketClass]} {isEnglish ? 'available' : 'còn'}
                </span>
              </div>
              <p className="mt-1 pl-5 text-sm font-bold text-slate-800 dark:text-slate-100">
                {formatPrice(SEAT_CLASS_PRICES[ticketClass], isEnglish)}
              </p>
            </>
          )

          return onSelectTicketClass ? (
            <button
              key={ticketClass}
              type="button"
              disabled={isUnavailable}
              aria-pressed={isSelected}
              aria-label={`${isEnglish ? 'Select' : 'Chọn'} ${classNames[ticketClass][isEnglish ? 'en' : 'vi']} · ${formatPrice(SEAT_CLASS_PRICES[ticketClass], isEnglish)}`}
              onClick={() => onSelectTicketClass(ticketClass)}
              className={className}
            >
              {content}
            </button>
          ) : (
            <div key={ticketClass} className={className}>
              {content}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap gap-3">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-rose-600 bg-rose-500" />{isEnglish ? 'Booked' : 'Đã đặt'}</span>
          {heldSeatCount > 0 && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-amber-600 bg-amber-400" />{isEnglish ? 'Held for this group' : 'Đang giữ chỗ'}</span>}
          {onSelectSeat && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-indigo-700 bg-indigo-600" />{isEnglish ? 'Selected' : 'Đang chọn'}</span>}
        </div>
        <span className="font-medium text-slate-500">
          {heldSeatCount > 0
            ? isEnglish
              ? `${bookedSeatCount} booked · ${heldSeatCount} held · ${availableSeatCount} available · max ${seatCapacity}`
              : `${bookedSeatCount} đã đặt · ${heldSeatCount} đang giữ chỗ · ${availableSeatCount} còn trống · ${seatCapacity} chỗ`
            : isEnglish
              ? `${bookedSeatCount} booked · ${availableSeatCount} available · max ${seatCapacity}`
              : `${bookedSeatCount} đã đặt · ${availableSeatCount} còn trống · ${seatCapacity} chỗ`}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          <span>{isEnglish ? 'Front of aircraft' : 'Đầu máy bay'}</span>
          <span>{isEnglish ? 'Tail' : 'Đuôi máy bay'}</span>
        </div>
        <div
          role="region"
          aria-label={isEnglish ? 'Seat rows, scroll horizontally to view all rows' : 'Các hàng ghế, cuộn ngang để xem toàn bộ sơ đồ'}
          tabIndex={0}
          className="max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-300 bg-gradient-to-r from-slate-100 via-white to-slate-100 px-2 dark:border-slate-600 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800"
        >
          <div className="flex w-max min-w-full items-start gap-1 py-3 sm:gap-1.5">
          {rows.map((row, rowIndex) => {
            const firstSeatClass = getSeatClass(row[0], seatCapacity)
            const rowClass = row.every((seat) => getSeatClass(seat, seatCapacity) === firstSeatClass)
              ? firstSeatClass
              : null
            let columnOffset = 0
            const configuredRow = cabinSeatRows?.[rowIndex]
            const rowSections = configuredRow?.sections ?? seatLayout.sections
            return (
              <div
                key={rowIndex}
                className={`flex w-11 shrink-0 flex-col items-center gap-1 rounded-lg border px-1 py-1.5 ${rowClass ? classBands[rowClass] : ''}`}
              >
                <span className="font-mono text-[10px] text-slate-400">{rowIndex + 1}</span>
                <div className="flex flex-col items-center">
                  {rowSections.map((sectionSize, sectionIndex) => {
                    const section = row.slice(columnOffset, columnOffset + sectionSize)
                    const shouldAddAisle = sectionIndex > 0
                    columnOffset += sectionSize
                    return (
                      <div
                        key={sectionIndex}
                        className={`flex flex-col gap-1 ${shouldAddAisle ? 'mt-3 border-t border-dashed border-slate-300 pt-3 dark:border-slate-600' : ''}`}
                      >
                        {section.map((seat) => renderSeat(seat))}
                      </div>
                    )
                  })}
                </div>
                <span className="font-mono text-[10px] text-slate-400">{rowIndex + 1}</span>
              </div>
            )
          })}
          </div>
        </div>
      </div>
      <p className="text-center text-[11px] leading-5 text-slate-500">
        {heldSeatCount > 0
          ? isEnglish
            ? 'Yellow seats are selected for other passengers in this group; they are not confirmed bookings.'
            : 'Ghế màu vàng đang được chọn cho hành khách khác trong cùng nhóm; đây chưa phải chỗ đã đặt chính thức.'
          : isEnglish
            ? `Aircraft configured with ${seatCapacity} seats. The class and listed fare are calculated from each seat's position. Seat selection is subject to confirmation.`
            : `Máy bay được cấu hình với ${seatCapacity} ghế. Hạng và giá vé được tính theo vị trí từng ghế. Chọn ghế trực tuyến chưa giữ chỗ cho đến khi xác nhận.`}
      </p>
    </div>
  )

  function renderSeat(seat: string) {
    const reservation = occupiedBySeat.get(seat)
    const isOccupied = reservation !== undefined
    const isHeld = reservation?.trang_thai === 'Dang giu cho'
    const isSelected = normalizeSeatNumber(selectedSeat ?? '') === seat
    const ticketClass = getSeatClass(seat, seatCapacity)
    if (!ticketClass) return null
    const fare = SEAT_CLASS_PRICES[ticketClass]
    const classLabel = classNames[ticketClass][isEnglish ? 'en' : 'vi']
    const reservationLabel = isHeld
      ? (isEnglish ? 'Held for this group' : 'Đang giữ chỗ')
      : (isEnglish ? 'Booked' : 'Đã đặt')
    const seatTitle = isOccupied
      ? `${seat} · ${reservationLabel} · ${classLabel} · ${formatPrice(fare, isEnglish)}`
      : `${seat} · ${classLabel} · ${formatPrice(fare, isEnglish)}`
    const classLocked = lockedTicketClass !== undefined && ticketClass !== lockedTicketClass
    const isDisabled = isOccupied || !onSelectSeat || classLocked

    return (
      <button
        key={seat}
        type="button"
        disabled={isDisabled}
        aria-pressed={isSelected}
        aria-label={seatTitle}
        title={classLocked && !isOccupied
          ? `${seatTitle} · ${isEnglish ? 'Cannot change class on a ticket with payment history' : 'Không thể đổi hạng ghế của vé có lịch sử thanh toán'}`
          : seatTitle}
        onClick={() => onSelectSeat?.(seat)}
        className={`flex h-7 min-w-7 items-center justify-center rounded-md border text-[9px] font-bold transition-colors sm:h-8 sm:min-w-8 sm:text-[10px] ${
          isHeld
            ? 'cursor-not-allowed border-amber-600 bg-amber-400 text-amber-950'
            : isOccupied
            ? 'cursor-not-allowed border-rose-700 bg-rose-600 text-white'
            : isSelected
              ? 'border-indigo-800 bg-indigo-600 text-white ring-2 ring-indigo-300 dark:ring-indigo-400/50'
              : classLocked
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-300 opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
                : `${availableSeatStyles[ticketClass]} ${onSelectSeat ? 'cursor-pointer' : 'cursor-default'}` 
        }`}
      >
        {isOccupied ? <Armchair size={13} aria-hidden="true" /> : seat.slice(-1)}
      </button>
    )
  }
}
