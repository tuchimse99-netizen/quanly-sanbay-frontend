import { Inbox } from 'lucide-react'

export function EmptyState({ title = 'No data found', description = 'Try changing your search or filters.' }: { title?: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400 dark:bg-[#242630] dark:text-[#c9a66b]"><Inbox size={28} /></div>
      <h3 className="font-semibold text-slate-800 dark:text-[#f5efe5]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    </div>
  )
}
