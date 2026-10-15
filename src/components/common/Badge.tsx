import { cn } from '../../lib/utils'

const styles: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  Inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  Draft: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  'Out of stock': 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  Pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  Processing: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  Shipped: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
  Delivered: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  Cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  'Sẵn sàng': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'Đang sử dụng': 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  'Bảo trì': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  'Đang hoạt động': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'Ngừng hoạt động': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  'Đã đặt': 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  'Đã check-in': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'Đã hủy': 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  'Hủy': 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  Ready: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'In use': 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  'Under maintenance': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  Booked: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  'Checked in': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'On time': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  Delayed: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
}

export function Badge({ value }: { value: string }) {
  return <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-medium', styles[value] ?? styles.Inactive)}>{value}</span>
}
