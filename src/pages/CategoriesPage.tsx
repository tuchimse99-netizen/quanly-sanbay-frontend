import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppStore } from '../store/useAppStore'
import type { Category, CategoryStatus } from '../types'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { SearchInput } from '../components/common/SearchInput'
import { Badge } from '../components/common/Badge'
import { Modal } from '../components/common/Modal'
import { EmptyState } from '../components/common/EmptyState'

const blank: Category = { id: '', name: '', description: '', products: 0, status: 'Active' }

export function CategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory, addToast } = useAppStore()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'All' | CategoryStatus>('All')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category>(blank)
  const filtered = useMemo(() => categories.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(search.toLowerCase()) && (status === 'All' || c.status === status)), [categories, search, status])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing.name.trim()) { addToast('Category name is required.', 'error'); return }
    if (categories.some((c) => c.id === editing.id)) { updateCategory(editing); addToast('Category updated.') }
    else { addCategory({ ...editing, id: `C-${String(Date.now()).slice(-4)}` }); addToast('Category created.') }
    setOpen(false)
  }
  const remove = (id: string) => { if (window.confirm('Delete this category?')) { deleteCategory(id); addToast('Category deleted.') } }

  return (
    <>
      <PageHeader title="Categories" description="Organize your catalog into manageable groups." actions={<Button icon={<Plus size={17} />} onClick={() => { setEditing({ ...blank }); setOpen(true) }}>Add category</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row"><div className="flex-1"><SearchInput value={search} onChange={setSearch} placeholder="Search categories..." /></div><select value={status} onChange={(e) => setStatus(e.target.value as 'All' | CategoryStatus)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"><option>All</option><option>Active</option><option>Inactive</option></select></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 ? <div className="col-span-full rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><EmptyState /></div> : filtered.map((category) => <div key={category.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"><div className="flex items-start justify-between"><div className="rounded-xl bg-brand-50 p-3 text-brand-600 dark:bg-brand-500/10"><span className="text-lg">▦</span></div><Badge value={category.status} /></div><h3 className="mt-5 font-semibold">{category.name}</h3><p className="mt-1 min-h-10 text-sm text-slate-500">{category.description}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800"><span className="text-sm text-slate-500">{category.products} products</span><div className="flex gap-1"><Button variant="ghost" size="sm" icon={<Pencil size={15} />} onClick={() => { setEditing({ ...category }); setOpen(true) }} /><Button variant="ghost" size="sm" icon={<Trash2 size={15} />} onClick={() => remove(category.id)} /></div></div></div>)}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit category' : 'Add category'}>
        <form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">Name<input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label><label className="block text-sm font-medium">Description<textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="mt-1 min-h-24 w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800" /></label><label className="block text-sm font-medium">Status<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as CategoryStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"><option>Active</option><option>Inactive</option></select></label><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save category</Button></div></form>
      </Modal>
    </>
  )
}