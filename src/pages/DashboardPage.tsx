import { AlertCircle, ArrowRight, Building2, CheckCircle2, Clock3, Loader2, Plane, RefreshCw, Ticket, Users } from 'lucide-react'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Flight, FlightStatus } from '../types'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { api } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

interface DashboardMetrics {
  total_flights: number
  flights_today: number
  upcoming_flights: number
  today_delayed_flights: number
  today_cancelled_flights: number
  total_passengers: number
  active_passengers: number
  operational_gates: number
  total_gates: number
  ready_runways: number
  total_runways: number
  tickets_today: number
  checkins_today: number
}

interface DashboardResponse {
  status: 'success' | 'error'
  data?: {
    metrics: DashboardMetrics
    upcoming_flights: Flight[]
  }
  message?: string
}

const zeroMetrics: DashboardMetrics = {
  total_flights: 0,
  flights_today: 0,
  upcoming_flights: 0,
  today_delayed_flights: 0,
  today_cancelled_flights: 0,
  total_passengers: 0,
  active_passengers: 0,
  operational_gates: 0,
  total_gates: 0,
  ready_runways: 0,
  total_runways: 0,
  tickets_today: 0,
  checkins_today: 0,
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'
}

function formatDateTime(value: string, language: 'vi' | 'en'): string {
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(date)
}

function flightStatusLabel(status: FlightStatus, isEnglish: boolean): string {
  if (status === 'Dung gio') return isEnglish ? 'On time' : 'Đúng giờ'
  if (status === 'Hoan') return isEnglish ? 'Delayed' : 'Hoãn'
  return isEnglish ? 'Cancelled' : 'Hủy'
}

function MetricCard({
  title,
  value,
  caption,
  icon,
  accent,
}: {
  title: string
  value: string
  caption: string
  icon: ReactNode
  accent: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        </div>
        <div className={`rounded-xl p-2.5 ${accent}`}>{icon}</div>
      </div>
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{caption}</p>
    </div>
  )
}

export function DashboardPage() {
  const language = useAppStore((state) => state.language)
  const isEnglish = language === 'en'
  const [metrics, setMetrics] = useState<DashboardMetrics>(zeroMetrics)
  const [upcomingFlights, setUpcomingFlights] = useState<Flight[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadDashboard = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<DashboardResponse>('/dashboard_api.php')
      if (data.status !== 'success' || !data.data || !data.data.metrics || !Array.isArray(data.data.upcoming_flights)) {
        throw new Error(data.message || 'API không trả về dữ liệu tổng quan hợp lệ.')
      }
      setMetrics(data.data.metrics)
      setUpcomingFlights(data.data.upcoming_flights)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [])

  return (
    <>
      <PageHeader
        title={isEnglish ? 'Airport Overview' : 'Tổng quan Sân bay'}
        description={isEnglish ? 'Current flight, passenger, and airport infrastructure status.' : 'Tình hình chuyến bay, hành khách và năng lực hạ tầng từ dữ liệu hiện tại.'}
        actions={
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadDashboard()} loading={isLoading}>
            {isEnglish ? 'Refresh' : 'Tải lại'}
          </Button>
        }
      />

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{isEnglish ? 'Unable to load overview:' : 'Không tải được dữ liệu tổng quan:'} {loadError}</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadDashboard()}>{isEnglish ? 'Try again' : 'Thử lại'}</button>
          </div>
        </div>
      )}

      {isLoading && metrics.total_flights === 0 ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500" role="status">
          <Loader2 size={18} className="animate-spin" />
          {isEnglish ? 'Loading airport overview...' : 'Đang tải tổng quan sân bay...'}
        </div>
      ) : !loadError ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title={isEnglish ? 'Total flights' : 'Tổng chuyến bay'}
              value={metrics.total_flights.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}
              caption={isEnglish
                ? `${metrics.flights_today} today · ${metrics.upcoming_flights} upcoming · ${metrics.today_delayed_flights} delayed · ${metrics.today_cancelled_flights} cancelled`
                : `${metrics.flights_today} hôm nay · ${metrics.upcoming_flights} sắp khởi hành · ${metrics.today_delayed_flights} hoãn · ${metrics.today_cancelled_flights} hủy`}
              icon={<Plane size={20} />}
              accent="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400"
            />
            <MetricCard
              title={isEnglish ? 'Passengers' : 'Hành khách'}
              value={metrics.total_passengers.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}
              caption={isEnglish ? `${metrics.active_passengers} active profiles` : `${metrics.active_passengers} hồ sơ đang hoạt động`}
              icon={<Users size={20} />}
              accent="bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400"
            />
            <MetricCard
              title={isEnglish ? 'Operational gates' : 'Cổng hoạt động'}
              value={`${metrics.operational_gates} / ${metrics.total_gates}`}
              caption={isEnglish ? 'Ready or in use' : 'Sẵn sàng hoặc đang sử dụng'}
              icon={<Building2 size={20} />}
              accent="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
            />
            <MetricCard
              title={isEnglish ? 'Runways ready' : 'Đường băng sẵn sàng'}
              value={`${metrics.ready_runways} / ${metrics.total_runways}`}
              caption={isEnglish ? 'Runways not under maintenance' : 'Đường băng không ở trạng thái bảo trì'}
              icon={<CheckCircle2 size={20} />}
              accent="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            />
          </div>

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{isEnglish ? 'Upcoming flights' : 'Chuyến bay sắp khởi hành'}</h2>
                <p className="text-xs text-slate-500">{isEnglish ? 'Non-cancelled flights, ordered by departure time' : 'Các chuyến chưa hủy, sắp xếp theo giờ khởi hành'}</p>
              </div>
              <Link to="/flights" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                {isEnglish ? 'Open flight schedule' : 'Mở lịch chuyến bay'} <ArrowRight size={16} />
              </Link>
            </div>
            {isLoading && upcomingFlights.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 size={17} className="animate-spin" /> {isEnglish ? 'Loading flights...' : 'Đang tải chuyến bay...'}
              </div>
            ) : upcomingFlights.length === 0 ? (
              <EmptyState title={isEnglish ? 'No upcoming flights' : 'Không có chuyến bay sắp tới'} description={isEnglish ? 'Upcoming flights will appear here.' : 'Lịch bay tiếp theo sẽ hiển thị tại đây.'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50">
                    <tr>
                      <th className="px-5 py-3">{isEnglish ? 'Flight' : 'Chuyến bay'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Route' : 'Hành trình'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Departure' : 'Khởi hành'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Gate / Runway' : 'Cổng / Đường băng'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingFlights.map((flight) => (
                      <tr key={flight.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-5 py-4">
                          <span className="block font-semibold text-slate-900 dark:text-white">{flight.ma_chuyenbay}</span>
                          <span className="text-xs text-slate-500">{flight.hang_hang_khong}</span>
                        </td>
                        <td className="px-5 py-4">{flight.diem_di} <span className="text-slate-400">→</span> {flight.diem_den}</td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-slate-400" />{formatDateTime(flight.gio_khoihanh, language)}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="block">{flight.ma_cong || (isEnglish ? 'Unassigned' : 'Chưa phân cổng')}</span>
                          <span className="text-xs text-slate-500">{flight.ma_duong_bang ? `${isEnglish ? 'Runway' : 'Đường băng'} ${flight.ma_duong_bang}` : (isEnglish ? 'No runway assigned' : 'Chưa phân đường băng')}</span>
                        </td>
                        <td className="px-5 py-4"><Badge value={flightStatusLabel(flight.trang_thai, isEnglish)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Link to="/tickets" className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{isEnglish ? 'Tickets created today' : 'Vé tạo hôm nay'}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{metrics.tickets_today.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}</p>
                </div>
                <TicketIconWithArrow />
              </div>
            </Link>
            <Link to="/tickets" className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{isEnglish ? 'Check-ins today' : 'Check-in hôm nay'}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{metrics.checkins_today.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <CheckCircle2 size={20} />
                </div>
              </div>
            </Link>
          </div>
        </>
      ) : null}
    </>
  )
}

function TicketIconWithArrow() {
  return (
    <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700 group-hover:text-sky-800 dark:bg-sky-500/10 dark:text-sky-400">
      <Ticket size={20} />
    </div>
  )
}
