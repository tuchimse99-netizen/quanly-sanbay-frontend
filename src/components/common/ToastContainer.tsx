import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export function ToastContainer() {
  const { toasts, removeToast } = useAppStore()
  return (
    <div className="fixed bottom-5 right-5 z-[70] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div key={toast.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {toast.type === 'success' ? <CheckCircle2 className="text-emerald-500" size={20} /> : toast.type === 'error' ? <XCircle className="text-rose-500" size={20} /> : <Info className="text-blue-500" size={20} />}
          <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{toast.message}</p>
          <button onClick={() => removeToast(toast.id)} className="text-slate-400"><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}
