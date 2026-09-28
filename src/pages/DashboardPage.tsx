import { Box, DollarSign, ShoppingCart, Users } from 'lucide-react'
import { useState } from 'react'
import { analyticsRevenue, revenueData } from '../data/mockData'
import { PageHeader } from '../components/common/PageHeader'
import { StatCard } from '../components/dashboard/StatCard'
import { RevenueChart } from '../components/dashboard/RevenueChart'
import { RecentOrders } from '../components/dashboard/RecentOrders'
import { TopProducts } from '../components/dashboard/TopProducts'

const ranges = ['7 days', '30 days', '3 months', '12 months'] as const

export function DashboardPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>('30 days')
  const chartData = range === '12 months' ? analyticsRevenue.map((item) => ({ label: item.label, revenue: item.revenue, orders: item.orders })) : revenueData
  return (
    <>
      <PageHeader title="Dashboard" description="Track your store performance at a glance." actions={
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {ranges.map((item) => <button key={item} onClick={() => setRange(item)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${range === item ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{item}</button>)}
        </div>
      } />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Revenue" value="$74,200" change="+12.8%" icon={<DollarSign size={19} />} />
        <StatCard title="Orders" value="1,284" change="+8.4%" icon={<ShoppingCart size={19} />} />
        <StatCard title="Customers" value="4,892" change="+14.2%" icon={<Users size={19} />} />
        <StatCard title="Products" value="186" change="+4.6%" icon={<Box size={19} />} />
      </div>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4"><h2 className="font-semibold">Revenue Overview</h2><p className="text-xs text-slate-500">{range} performance</p></div>
        <RevenueChart data={chartData} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]"><RecentOrders /><TopProducts /></div>
    </>
  )
}
