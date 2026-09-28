import { useMemo, useState } from 'react'

export function usePagination<T>(items: T[], pageSize = 8) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(() => items.slice((safePage - 1) * pageSize, safePage * pageSize), [items, pageSize, safePage])

  const goToPage = (nextPage: number) => setPage(Math.min(Math.max(nextPage, 1), totalPages))

  return { page: safePage, pageSize, totalPages, paginatedItems, goToPage, resetPage: () => setPage(1) }
}
