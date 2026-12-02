import axios from 'axios'
import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Banknote,
  Clock3,
  Loader2,
  Plane,
  RefreshCw,
  TicketCheck,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { api } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

interface AnalyticsMetrics {
  total_flights: number
  delayed_flights: number
  cancelled_flights: number
  delay_rate: number
  total_passengers: number
  active_passengers: number
  total_tickets: number
  total_checkins: number
  checked_in_ticket_revenue: number
}

interface DailyFlightReport {
  date: string
  total_flights: number
  on_time_flights: number
  delayed_flights: number
  cancelled_flights: number
  passenger_count: number
}

interface HourlyFlightReport {
  hour: number
  total_flights: number
  on_time_flights: number
  delayed_flights: number
  cancelled_flights: number
}

interface AnalyticsResponse {
  status: 'success' | 'error'
  data?: {
    metrics: AnalyticsMetrics
    daily_flights: DailyFlightReport[]
    hourly_flights: HourlyFlightReport[]
  }
  message?: string
}

const zeroMetrics: AnalyticsMetrics = {
  total_flights: 0,
  delayed_flights: 0,
  cancelled_flights: 0,
  delay_rate: 0,
  total_passengers: 0,
  active_passengers: 0,
  total_tickets: 0,
  total_checkins: 0,
  checked_in_ticket_revenue: 0,
}

const statusColors = {
  onTime: '#10b981',
  delayed: '#f59e0b',
  cancelled: '#f43f5e',
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message
  }
  return error instanceof Error ? error.message : 'An unknown error occurred.'
}

function isAnalyticsMetrics(value: unknown): value is AnalyticsMetrics {
  return typeof value === 'object'
    && value !== null
    && 'total_flights' in value && typeof value.total_flights === 'number'
    && 'delayed_flights' in value && typeof value.delayed_flights === 'number'
    && 'cancelled_flights' in value && typeof value.cancelled_flights === 'number'
    && 'delay_rate' in value && typeof value.delay_rate === 'number'
    && 'total_passengers' in value && typeof value.total_passengers === 'number'
    && 'active_passengers' in value && typeof value.active_passengers === 'number'
    && 'total_tickets' in value && typeof value.total_tickets === 'number'
    && 'total_checkins' in value && typeof value.total_checkins === 'number'
    && 'checked_in_ticket_revenue' in value && typeof value.checked_in_ticket_revenue === 'number'
}

function formatReportDate(value: string, language: 'en' | 'vi'): string {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
        day: '2-digit',
        month: 'short',
      }).format(date)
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
  icon: React.ReactNode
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

export function AnalyticsPage() {
  const { language } = useAppStore()
  const isVietnamese = language === 'vi'
  const [metrics, setMetrics] = useState<AnalyticsMetrics>(zeroMetrics)
  const [dailyFlights, setDailyFlights] = useState<DailyFlightReport[]>([])
  const [hourlyFlights, setHourlyFlights] = useState<HourlyFlightReport[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadAnalytics = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get<AnalyticsResponse>('/analytics_api.php')
      if (
        data.status !== 'success'
        || !data.data
        || !isAnalyticsMetrics(data.data.metrics)
        || !Array.isArray(data.data.daily_flights)
        || !Array.isArray(data.data.hourly_flights)
      ) {
        throw new Error(data.message || 'The analytics API returned an invalid response.')
      }
      setMetrics(data.data.metrics)
      setDailyFlights(data.data.daily_flights)
      setHourlyFlights(data.data.hourly_flights)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadAnalytics()
  }, [])

  const statusData = [
    { name: isVietnamese ? 'Theo lịch' : 'On schedule', value: Math.max(metrics.total_flights - metrics.delayed_flights - metrics.cancelled_flights, 0), color: statusColors.onTime },
    { name: isVietnamese ? 'Hoãn' : 'Delayed', value: metrics.delayed_flights, color: statusColors.delayed },
    { name: isVietnamese ? 'Hủy' : 'Cancelled', value: metrics.cancelled_flights, color: statusColors.cancelled },
  ]

  return (
    <>
      <PageHeader
        title={isVietnamese ? 'Báo cáo & Thống kê' : 'Reports & Analytics'}
        description={isVietnamese
          ? 'Tổng hợp chuyến bay, hành khách, vé và doanh thu từ trước đến nay; lưu lượng theo giờ trong hôm nay.'
          : 'All-time flights, passengers, tickets, and revenue; hourly traffic for today.'}
        actions={
          <Button type="button" variant="secondary" icon={<RefreshCw size={15} />} onClick={() => void loadAnalytics()} loading={isLoading}>
            {isVietnamese ? 'Tải lại' : 'Refresh'}
          </Button>
        }
      />

      {loadError && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{isVietnamese ? 'Không tải được báo cáo:' : 'Unable to load report:'} {loadError}</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void loadAnalytics()}>
              {isVietnamese ? 'Thử lại' : 'Try again'}
            </button>
          </div>
        </div>
      )}

      {isLoading && dailyFlights.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500" role="status">
          <Loader2 size={18} className="animate-spin" />
          {isVietnamese ? 'Đang tải báo cáo sân bay...' : 'Loading airport reports...'}
        </div>
      ) : !loadError ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              title={isVietnamese ? 'Tổng chuyến bay' : 'Total flights'}
              value={metrics.total_flights.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')}
              caption={`${metrics.delayed_flights} ${isVietnamese ? 'hoãn' : 'delayed'} · ${metrics.cancelled_flights} ${isVietnamese ? 'hủy' : 'cancelled'} · ${isVietnamese ? 'từ trước đến nay' : 'all time'}`}
              icon={<Plane size={20} />}
              accent="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400"
            />
            <MetricCard
              title={isVietnamese ? 'Tỷ lệ hoãn chuyến' : 'Flight delay rate'}
              value={`${metrics.delay_rate.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')}%`}
              caption={isVietnamese ? 'Từ trước đến nay, không tính chuyến bị hủy' : 'All time, excluding cancelled flights'}
              icon={<Clock3 size={20} />}
              accent="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            />
            <MetricCard
              title={isVietnamese ? 'Hành khách' : 'Passengers'}
              value={metrics.total_passengers.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')}
              caption={`${metrics.active_passengers.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')} ${isVietnamese ? 'hồ sơ đang hoạt động' : 'active profiles'}`}
              icon={<Users size={20} />}
              accent="bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400"
            />
            <MetricCard
              title={isVietnamese ? 'Vé & Check-in' : 'Tickets & Check-ins'}
              value={metrics.total_tickets.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')}
              caption={`${metrics.total_checkins.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')} ${isVietnamese ? 'lượt check-in từ trước đến nay' : 'all-time check-ins'}`}
              icon={<TicketCheck size={20} />}
              accent="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
            />
            <MetricCard
              title={isVietnamese ? 'Tổng doanh thu vé đã check-in' : 'Checked-in ticket revenue'}
              value={new Intl.NumberFormat(isVietnamese ? 'vi-VN' : 'en-US', {
                style: 'currency',
                currency: 'VND',
                maximumFractionDigits: 0,
              }).format(metrics.checked_in_ticket_revenue)}
              caption={isVietnamese ? 'Lũy kế từ các vé đã thanh toán và check-in' : 'All-time revenue from paid, checked-in tickets'}
              icon={<Banknote size={20} />}
              accent="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            />
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  {isVietnamese ? 'Lưu lượng chuyến bay & hành khách' : 'Flight & passenger traffic'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isVietnamese ? 'Theo ngày từ chuyến bay đầu tiên đến hôm nay' : 'Daily totals from the first flight through today'}
                </p>
              </div>
              <div className="h-[300px]">
                <ResponsiveContainer>
                  <LineChart data={dailyFlights}>
                    <CartesianGrid vertical={false} strokeDasharray="4 4" />
                    <XAxis dataKey="date" tickFormatter={(value: string) => formatReportDate(value, language)} />
                    <YAxis yAxisId="flights" allowDecimals={false} />
                    <YAxis yAxisId="passengers" orientation="right" allowDecimals={false} />
                    <Tooltip
                      labelFormatter={(value) => formatReportDate(String(value), language)}
                      formatter={(value, name) => [
                        Number(value).toLocaleString(isVietnamese ? 'vi-VN' : 'en-US'),
                        name === 'total_flights'
                          ? (isVietnamese ? 'Chuyến bay' : 'Flights')
                          : (isVietnamese ? 'Hành khách có vé' : 'Ticketed passengers'),
                      ]}
                    />
                    <Line yAxisId="flights" type="monotone" dataKey="total_flights" name="total_flights" stroke="#4f7cff" strokeWidth={3} dot={{ r: 3 }} />
                    <Line yAxisId="passengers" type="monotone" dataKey="passenger_count" name="passenger_count" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {isVietnamese ? 'Cơ cấu trạng thái chuyến bay' : 'Flight status breakdown'}
              </h2>
              <p className="text-xs text-slate-500">
                {isVietnamese ? 'Từ trước đến nay' : 'All time'}
              </p>
              <div className="mt-3 h-[250px]">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3}>
                      {statusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip formatter={(value) => Number(value).toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {statusData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{item.value.toLocaleString(isVietnamese ? 'vi-VN' : 'en-US')}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <BarChart3 size={19} />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  {isVietnamese ? 'Lưu lượng chuyến bay theo giờ hôm nay' : 'Hourly flight traffic today'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isVietnamese ? 'Phân loại theo trạng thái chuyến bay' : 'Grouped by flight status'}
                </p>
              </div>
            </div>
            <div className="h-[300px]">
đ              <ResponsiveContainer>
                <BarChart data={hourlyFlights}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="hour" tickFormatter={(value: number) => `${String(value).padStart(2, '0')}:00`} />
                  <YAxis allowDecimals={false} />
                  <Tooltip
                    labelFormatter={(value) => `${String(value).padStart(2, '0')}:00`}
                    formatter={(value, name) => [
                      Number(value).toLocaleString(isVietnamese ? 'vi-VN' : 'en-US'),
                      name === 'on_time_flights'
                        ? (isVietnamese ? 'Theo lịch' : 'On schedule')
                        : name === 'delayed_flights'
                          ? (isVietnamese ? 'Hoãn' : 'Delayed')
                          : (isVietnamese ? 'Hủy' : 'Cancelled'),
                    ]}
                  />
                  <Bar dataKey="on_time_flights" stackId="flights" name="on_time_flights" fill={statusColors.onTime} />
                  <Bar dataKey="delayed_flights" stackId="flights" name="delayed_flights" fill={statusColors.delayed} />
                  <Bar dataKey="cancelled_flights" stackId="flights" name="cancelled_flights" fill={statusColors.cancelled} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      ) : null}
    </>
  )
}
