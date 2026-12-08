import { AlertCircle, ArrowRight, Building2, CheckCircle2, Clock3, Loader2, Plane, PlaneTakeoff, RefreshCw, Ticket, Users } from 'lucide-react'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Aircraft, Flight } from '../types'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { api } from '../lib/api'
import { flightDisplayStatusLabel } from '../lib/flightStatus'
import { useAppStore } from '../store/useAppStore'

interface DashboardMetrics {
  total_flights: number
  flights_today: number
  upcoming_flights: number
  today_delayed_flights: number
  today_cancelled_flights: number
  flights_in_air: number
  flights_arrived: number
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

interface AircraftResponse {
  status: 'success' | 'error'
  data?: { aircraft: Aircraft[] }
  message?: string
}

interface AircraftSummary {
  total: number
  atAirport: number
  flying: number
  maintenance: number
  grounded: number
  retired: number
}

const zeroMetrics: DashboardMetrics = {
  total_flights: 0,
  flights_today: 0,
  upcoming_flights: 0,
  today_delayed_flights: 0,
  today_cancelled_flights: 0,
  flights_in_air: 0,
  flights_arrived: 0,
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
    <div className="group relative overflow-hidden rounded-2xl border border-sky-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#191b27] dark:via-[#151724] dark:to-[#211d24] dark:shadow-black/20">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-500/[0.06] blur-2xl transition-colors group-hover:bg-sky-500/[0.12] dark:bg-[#d8754e]/[0.08]" />
      <div aria-hidden="true" className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-sky-500/35 to-transparent dark:via-[#d8754e]/35" />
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
  const theme = useAppStore((state) => state.theme)
  const isEnglish = language === 'en'
  const [metrics, setMetrics] = useState<DashboardMetrics>(zeroMetrics)
  const [upcomingFlights, setUpcomingFlights] = useState<Flight[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [aircraftSummary, setAircraftSummary] = useState<AircraftSummary | null>(null)
  const [aircraftLoading, setAircraftLoading] = useState(true)
  const [aircraftError, setAircraftError] = useState('')

  const loadDashboard = async (showLoading = true, skipCache = false) => {
    if (showLoading) setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<DashboardResponse>('/dashboard_api.php', { skipCache })
      if (data.status !== 'success' || !data.data || !data.data.metrics || !Array.isArray(data.data.upcoming_flights)) {
        throw new Error(data.message || 'API không trả về dữ liệu tổng quan hợp lệ.')
      }
      setMetrics(data.data.metrics)
      setUpcomingFlights(data.data.upcoming_flights)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      if (showLoading) setIsLoading(false)
    }
  }

  const loadAircraftSummary = async (showLoading = true, skipCache = false) => {
    if (showLoading) setAircraftLoading(true)
    setAircraftError('')
    try {
      const { data } = await api.get<AircraftResponse>('/aircraft_api.php', { skipCache })
      if (data.status !== 'success' || !data.data || !Array.isArray(data.data.aircraft)) {
        throw new Error(data.message || 'API không trả về danh sách máy bay hợp lệ.')
      }
      setAircraftSummary({
        total: data.data.aircraft.length,
        atAirport: data.data.aircraft.filter((item) => item.trang_thai === 'San sang').length,
        flying: data.data.aircraft.filter((item) => item.trang_thai === 'Dang bay').length,
        maintenance: data.data.aircraft.filter((item) => item.trang_thai === 'Bao tri').length,
        grounded: data.data.aircraft.filter((item) => item.trang_thai === 'Ngung khai thac').length,
        retired: data.data.aircraft.filter((item) => item.trang_thai === 'Da thanh ly').length,
      })
    } catch (error) {
      setAircraftError(getErrorMessage(error))
    } finally {
      if (showLoading) setAircraftLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()
    void loadAircraftSummary()
    const refreshTimer = window.setInterval(() => {
      void loadDashboard(false, true)
      void loadAircraftSummary(false, true)
    }, 60_000)
    return () => window.clearInterval(refreshTimer)
  }, [])

  const flightsNeedingAttention = useMemo(() => upcomingFlights
    .map((flight) => {
      const issues = [
        !flight.ma_dang_ky ? (isEnglish ? 'Aircraft not assigned' : 'Chưa phân máy bay') : '',
        !flight.ma_cong ? (isEnglish ? 'Gate not assigned' : 'Chưa phân cổng') : '',
        !flight.ma_duong_bang ? (isEnglish ? 'Runway not assigned' : 'Chưa phân đường băng') : '',
        flight.trang_thai === 'Hoan' ? (isEnglish ? 'Delayed' : 'Đang hoãn') : '',
      ].filter(Boolean)

      return { flight, issues }
    })
    .filter(({ issues }) => issues.length > 0), [isEnglish, upcomingFlights])

  return (
    <div className="relative isolate -mx-4 -mt-4 min-h-full overflow-hidden bg-[#eef6fc] px-4 pb-6 pt-4 dark:bg-gradient-to-br dark:from-[#11131d] dark:via-[#171823] dark:to-[#11131d] md:-mx-6 md:-mt-6 md:px-6 md:pt-6 lg:-mx-8 lg:-mt-8 lg:px-8 lg:pt-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -left-40 top-72 h-[30rem] w-[30rem] rounded-full bg-sky-500/[0.07] blur-3xl dark:bg-[#d8754e]/[0.08]" />
        <div className="absolute -right-48 top-[34rem] h-[34rem] w-[34rem] rounded-full bg-cyan-500/[0.08] blur-3xl dark:bg-[#c9a66b]/[0.07]" />
        <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(#7dd3fc_0.7px,transparent_0.7px)] [background-size:22px_22px] dark:opacity-[0.10] dark:[background-image:radial-gradient(#d5b9a2_0.7px,transparent_0.7px)]" />
        <div className="absolute -right-24 top-[28rem] h-56 w-[70%] -skew-x-[28deg] border-y border-sky-300/40 bg-gradient-to-b from-white/40 to-transparent dark:border-[#c9a66b]/10 dark:from-white/[0.025]" />
      </div>
      <div className="relative z-10">
      <section
        className={`relative isolate mb-6 overflow-hidden rounded-[1.75rem] px-6 py-7 text-white shadow-xl shadow-[#11131d]/10 sm:px-8 sm:py-9 lg:px-10 lg:py-10 ${
          theme === 'light'
            ? 'border border-sky-300 bg-gradient-to-r from-sky-600 via-sky-500 to-cyan-500'
            : 'border border-[#d8c8b6]/50 bg-[#11131d]'
        }`}
        style={{
          backgroundImage: theme === 'dark'
            ? 'radial-gradient(ellipse at 82% 5%, rgba(216,117,78,.36), transparent 34%), radial-gradient(ellipse at 66% 110%, rgba(201,166,107,.26), transparent 42%), linear-gradient(115deg, #11131d 8%, #191923 58%, #30242a 100%)'
            : undefined,
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 -top-36 h-80 w-80 rounded-full border border-white/10 bg-white/[0.03] sm:-right-8 sm:-top-44 sm:h-[28rem] sm:w-[28rem]" />
          <div className="absolute -right-10 -top-28 h-64 w-64 rounded-full border border-[#e7b994]/20 sm:right-6 sm:-top-32 sm:h-80 sm:w-80" />
          <div className="absolute -bottom-16 right-0 h-32 w-[56%] skew-x-[-28deg] border-t border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent sm:h-44" />
          <Plane className="absolute right-8 top-8 h-28 w-28 -rotate-12 text-white/20 dark:text-[#f4d3bc]/20 sm:right-20 sm:top-10 sm:h-44 sm:w-44" strokeWidth={0.8} />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent dark:via-[#d8754e]/70" />
        </div>
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/75 dark:text-[#e7b994]">
              {isEnglish ? 'Airport operations' : 'Điều hành sân bay'}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white dark:text-[#f5efe5] sm:text-4xl">
              {isEnglish ? 'Airport Overview' : 'Tổng quan Sân bay'}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/85 dark:text-slate-300 sm:text-base">
              {isEnglish ? 'Current flight, passenger, and airport infrastructure status.' : 'Tình hình chuyến bay, hành khách và năng lực hạ tầng từ dữ liệu hiện tại.'}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw size={15} />}
            onClick={() => { void loadDashboard(true, true); void loadAircraftSummary(true, true) }}
            loading={isLoading || aircraftLoading}
            className="shrink-0 border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            {isEnglish ? 'Refresh' : 'Tải lại'}
          </Button>
        </div>
      </section>

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{isEnglish ? 'Unable to load overview:' : 'Không tải được dữ liệu tổng quan:'} {loadError}</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadDashboard(true, true)}>{isEnglish ? 'Try again' : 'Thử lại'}</button>
          </div>
        </div>
      )}

      {aircraftError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{isEnglish ? 'Unable to load aircraft count:' : 'Không tải được số liệu máy bay:'} {aircraftError}</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadAircraftSummary(true, true)}>{isEnglish ? 'Try again' : 'Thử lại'}</button>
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              title={isEnglish ? 'Total flights' : 'Tổng chuyến bay'}
              value={metrics.total_flights.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}
              caption={isEnglish
                ? `${metrics.flights_today} today · ${metrics.upcoming_flights} upcoming · ${metrics.flights_in_air} in flight · ${metrics.flights_arrived} arrived · ${metrics.today_delayed_flights} delayed · ${metrics.today_cancelled_flights} cancelled`
                : `${metrics.flights_today} hôm nay · ${metrics.upcoming_flights} sắp khởi hành · ${metrics.flights_in_air} đang bay · ${metrics.flights_arrived} đã đến · ${metrics.today_delayed_flights} hoãn · ${metrics.today_cancelled_flights} hủy`}
              icon={<Plane size={20} />}
              accent="bg-sky-100 text-sky-700 dark:bg-[#d8754e]/15 dark:text-[#e79070]"
            />
            <MetricCard
              title={isEnglish ? 'Passengers' : 'Hành khách'}
              value={metrics.total_passengers.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}
              caption={isEnglish ? `${metrics.active_passengers} active profiles` : `${metrics.active_passengers} hồ sơ đang hoạt động`}
              icon={<Users size={20} />}
              accent="bg-[#f2e9ed] text-[#9b5b69] dark:bg-[#b56b7a]/15 dark:text-[#d38d99]"
            />
            <MetricCard
              title={isEnglish ? 'Operational gates' : 'Cổng hoạt động'}
              value={`${metrics.operational_gates} / ${metrics.total_gates}`}
              caption={isEnglish ? 'Ready or in use' : 'Sẵn sàng hoặc đang sử dụng'}
              icon={<Building2 size={20} />}
              accent="bg-[#e6f0eb] text-[#467d64] dark:bg-[#5b9b79]/15 dark:text-[#8dc3a6]"
            />
            <MetricCard
              title={isEnglish ? 'Runways ready' : 'Đường băng sẵn sàng'}
              value={`${metrics.ready_runways} / ${metrics.total_runways}`}
              caption={isEnglish ? 'Runways currently ready for use' : 'Đường băng hiện sẵn sàng sử dụng'}
              icon={<CheckCircle2 size={20} />}
              accent="bg-[#f6efdf] text-[#a47b31] dark:bg-[#c9a66b]/15 dark:text-[#dfc183]"
            />
            <MetricCard
              title={isEnglish ? 'Aircraft' : 'Máy bay'}
              value={aircraftSummary?.total.toLocaleString(isEnglish ? 'en-US' : 'vi-VN') ?? (aircraftLoading ? '…' : '—')}
              caption={aircraftSummary
                ? (isEnglish
                  ? `${aircraftSummary.atAirport} at airport/ready · ${aircraftSummary.flying} in flight · ${aircraftSummary.maintenance} under maintenance · ${aircraftSummary.grounded} grounded · ${aircraftSummary.retired} retired`
                  : `${aircraftSummary.atAirport} tại sân bay/sẵn sàng · ${aircraftSummary.flying} đang bay · ${aircraftSummary.maintenance} đang bảo dưỡng · ${aircraftSummary.grounded} ngừng khai thác · ${aircraftSummary.retired} đã thanh lý`)
                : (isEnglish ? 'Count unavailable' : 'Chưa có số liệu')}
              icon={<PlaneTakeoff size={20} />}
              accent="bg-[#eceaf4] text-[#71628e] dark:bg-[#8e7cb5]/15 dark:text-[#b6a5dc]"
            />
          </div>

          <section aria-label={isEnglish ? 'Operational attention' : 'Lưu ý điều hành'} className="mt-5 overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm dark:border-amber-900/50 dark:bg-slate-900 dark:shadow-soft">
            <div className="flex flex-col gap-1 border-b border-amber-100 px-5 py-4 dark:border-amber-900/40 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{isEnglish ? 'Operational attention' : 'Lưu ý điều hành'}</h2>
                <p className="text-xs text-slate-500">
                  {isEnglish
                    ? `Checks the next ${upcomingFlights.length} scheduled flights; statuses are based on the saved schedule.`
                    : `Kiểm tra ${upcomingFlights.length} chuyến sắp tới; trạng thái dựa trên lịch đã lưu.`}
                </p>
              </div>
              <Link to="/flights" className="text-sm font-semibold text-[#a95034] hover:underline dark:text-[#e79070]">
                {isEnglish ? 'Open flight schedule' : 'Mở lịch chuyến bay'}
              </Link>
            </div>
            {flightsNeedingAttention.length === 0 ? (
              <p className="px-5 py-4 text-sm text-emerald-700 dark:text-emerald-300">
                {isEnglish ? 'No missing assignments or delays in the listed flights.' : 'Không có chuyến nào thiếu phân công hoặc đang hoãn trong danh sách.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {flightsNeedingAttention.slice(0, 5).map(({ flight, issues }) => (
                  <li key={flight.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {flight.ma_chuyenbay} · {flight.diem_di} → {flight.diem_den}
                    </span>
                    <span className="text-xs text-amber-700 dark:text-amber-300">{issues.join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-5 overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#171925]/90 dark:shadow-black/20">
            <div className="flex flex-col gap-3 border-b border-sky-200 bg-sky-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-gradient-to-r dark:from-[#1b1d29] dark:to-[#211d24]">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{isEnglish ? 'Upcoming flights' : 'Chuyến bay sắp khởi hành'}</h2>
                <p className="text-xs text-slate-500">{isEnglish ? 'Non-cancelled flights, ordered by departure time' : 'Các chuyến chưa hủy, sắp xếp theo giờ khởi hành'}</p>
              </div>
              <Link to="/flights" className="inline-flex items-center gap-1 text-sm font-medium text-[#b95838] hover:text-[#94462e] dark:text-[#e79070] dark:hover:text-[#f1a17f]">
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
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead className="bg-sky-50 text-xs text-slate-500 dark:bg-white/[0.025]">
                    <tr>
                      <th className="px-5 py-3">{isEnglish ? 'Flight' : 'Chuyến bay'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Aircraft' : 'Máy bay'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Route' : 'Hành trình'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Departure' : 'Khởi hành'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Gate / Runway' : 'Cổng / Đường băng'}</th>
                      <th className="px-5 py-3">{isEnglish ? 'Status' : 'Trạng thái'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingFlights.map((flight) => (
                      <tr key={flight.id} className="border-t border-sky-100 transition-colors hover:bg-sky-50 dark:border-white/[0.06] dark:hover:bg-white/[0.025]">
                        <td className="px-5 py-4">
                          <span className="block font-semibold text-slate-900 dark:text-white">{flight.ma_chuyenbay}</span>
                          <span className="text-xs text-slate-500">{flight.hang_hang_khong}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="block font-mono font-medium">{flight.ma_dang_ky || (isEnglish ? 'Unassigned' : 'Chưa phân máy bay')}</span>
                          {flight.dong_may_bay && <span className="text-xs text-slate-500">{flight.dong_may_bay}</span>}
                        </td>
                        <td className="px-5 py-4">{flight.diem_di} <span className="text-slate-400">→</span> {flight.diem_den}</td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-slate-400" />{formatDateTime(flight.gio_khoihanh, language)}</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="block">{flight.ma_cong || (isEnglish ? 'Unassigned' : 'Chưa phân cổng')}</span>
                          <span className="text-xs text-slate-500">{flight.ma_duong_bang ? `${isEnglish ? 'Runway' : 'Đường băng'} ${flight.ma_duong_bang}` : (isEnglish ? 'No runway assigned' : 'Chưa phân đường băng')}</span>
                        </td>
                        <td className="px-5 py-4"><Badge value={flightDisplayStatusLabel(flight.trang_thai, flight.gio_khoihanh, isEnglish)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Link to="/tickets" className="group relative overflow-hidden rounded-2xl border border-sky-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#191b27] dark:to-[#211d24] dark:shadow-[0_12px_30px_-20px_rgba(70,49,39,0.28)] dark:hover:border-[#d8754e]/60">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{isEnglish ? 'Tickets created today' : 'Vé tạo hôm nay'}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{metrics.tickets_today.toLocaleString(isEnglish ? 'en-US' : 'vi-VN')}</p>
                </div>
                <TicketIconWithArrow />
              </div>
            </Link>
            <Link to="/tickets" className="group relative overflow-hidden rounded-2xl border border-sky-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#191b27] dark:to-[#211f21] dark:shadow-[0_12px_30px_-20px_rgba(70,49,39,0.28)] dark:hover:border-[#c9a66b]/60">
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
      </div>
    </div>
  )
}

function TicketIconWithArrow() {
  return (
    <div className="rounded-xl bg-sky-100 p-2.5 text-sky-700 transition-colors group-hover:bg-sky-200 dark:bg-[#d8754e]/15 dark:text-[#e79070] dark:group-hover:bg-[#d8754e]/20">
      <Ticket size={20} />
    </div>
  )
}
