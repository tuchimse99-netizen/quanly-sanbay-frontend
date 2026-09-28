import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 dark:border-slate-700">
      <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page === 1} icon={<ChevronLeft size={15} />} onClick={() => onPageChange(page - 1)}>Previous</Button>
        <Button variant="secondary" size="sm" disabled={page === totalPages} icon={<ChevronRight size={15} />} onClick={() => onPageChange(page + 1)}>Next</Button>
      </div>
    </div>
  )
}
