import { ArrowUpRight } from 'lucide-react'
import { orders } from '../../data/mockData'
import { formatCurrency } from '../../lib/utils'
import { Badge } from '../common/Badge'
import { Link } from 'react-router-dom'

export function RecentOrders() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div><h2 className="font-semibold text-slate-900 dark:text-white">Recent Orders</h2><p className="text-xs text-slate-500">Latest transactions</p></div>
        <Link to="/orders" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600">View all <ArrowUpRight size={14} /></Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50"><tr><th className="px-5 py-3 font-medium">Order</th><th className="px-5 py-3 font-medium">Customer</th><th className="px-5 py-3 font-medium">Total</th><th className="px-5 py-3 font-medium">Status</th></tr></thead>
          <tbody>{orders.slice(0, 5).map((order) => <tr key={order.id} className="border-t border-slate-100 dark:border-slate-800"><td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">{order.id}</td><td className="px-5 py-3 text-slate-600 dark:text-slate-400">{order.customer}</td><td className="px-5 py-3 font-medium">{formatCurrency(order.total)}</td><td className="px-5 py-3"><Badge value={order.status} /></td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
