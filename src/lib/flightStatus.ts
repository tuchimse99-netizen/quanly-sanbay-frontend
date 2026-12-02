import type { FlightStatus } from '../types'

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
