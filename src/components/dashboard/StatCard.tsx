import type { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string
  change: string
  positive?: boolean
  icon: ReactNode
}

export function StatCard({ title, value, change, positive = true, icon }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        </div>
        <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">{icon}</div>
      </div>
      <p className="mt-4 text-xs text-slate-500"><span className={positive ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>{change}</span> vs previous period</p>
    </div>
  )
}
