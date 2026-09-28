import { products } from '../../data/mockData'
import { formatCurrency } from '../../lib/utils'

export function TopProducts() {
  const top = [...products].sort((a, b) => b.sales - a.sales).slice(0, 5)
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800"><h2 className="font-semibold">Top Products</h2><p className="text-xs text-slate-500">By units sold</p></div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {top.map((product, index) => (
          <div key={product.id} className="flex items-center gap-3 px-5 py-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm dark:bg-slate-800">{index + 1}</div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-lg dark:bg-brand-500/10">{product.image}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{product.name}</p><p className="text-xs text-slate-500">{product.sales} sold</p></div>
            <p className="text-sm font-semibold">{formatCurrency(product.price)}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
