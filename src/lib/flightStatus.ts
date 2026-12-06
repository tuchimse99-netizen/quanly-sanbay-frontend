import type { FlightStatus } from '../types'

export type FlightDisplayStatus = FlightStatus | 'Scheduled'

export function flightDisplayStatus(status: FlightStatus, departureTime: string, now = Date.now()): FlightDisplayStatus {
  const departureValue = departureTime.replace(' ', 'T')
  const departureTimestamp = new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(departureValue) ? departureValue : `${departureValue}+07:00`,
  ).getTime()

  if (status === 'Dung gio' && departureTimestamp - now > 6 * 60 * 60 * 1000) {
    return 'Scheduled'
  }
  return status
}

export function flightDisplayStatusLabel(status: FlightStatus, departureTime: string, isEnglish: boolean, now = Date.now()): string {
  const displayStatus = flightDisplayStatus(status, departureTime, now)
  if (displayStatus === 'Scheduled') return isEnglish ? 'Scheduled / On sale' : 'Đã lên lịch / Mở bán'
  return flightStatusLabel(displayStatus, isEnglish)
}

export function flightStatusLabel(status: FlightStatus, isEnglish: boolean): string {
  const labels: Record<FlightStatus, { vi: string; en: string }> = {
    'Dung gio': { vi: 'Chuẩn bị bay', en: 'Preparing to depart' },
    Hoan: { vi: 'Hoãn', en: 'Delayed' },
    Huy: { vi: 'Hủy', en: 'Cancelled' },
    'Dang bay': { vi: 'Đang bay', en: 'In flight' },
    'Da den': { vi: 'Đã đến nơi', en: 'Arrived' },
  }
  return labels[status][isEnglish ? 'en' : 'vi']
}
