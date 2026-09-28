import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppStore } from '../store/useAppStore'
import type { Product, ProductStatus } from '../types'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { SearchInput } from '../components/common/SearchInput'
import { Badge } from '../components/common/Badge'
import { Modal } from '../components/common/Modal'
import { Pagination } from '../components/common/Pagination'
import { EmptyState } from '../components/common/EmptyState'
import { formatCurrency } from '../lib/utils'
import { usePagination } from '../hooks/usePagination'

const blank: Product = { id: '', name: '', category: 'Electronics', price: 0, stock: 0, status: 'Active', sales: 0, image: '📦', createdAt: new Date().toISOString().slice(0, 10) }

export function ProductsPage() {
  const { products, addProduct, updateProduct, deleteProduct, addToast } = useAppStore()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'All' | ProductStatus>('All')
  const [sort, setSort] = useState('newest')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product>(blank)

  const filtered = useMemo(() => {
    const result = products.filter((p) => `${p.name} ${p.category} ${p.id}`.toLowerCase().includes(search.toLowerCase()) && (status === 'All' || p.status === status))
    return [...result].sort((a, b) => sort === 'price-high' ? b.price - a.price : sort === 'price-low' ? a.price - b.price : sort === 'name' ? a.name.localeCompare(b.name) : b.createdAt.localeCompare(a.createdAt))
  }, [products, search, status, sort])
  const pagination = usePagination(filtered, 6)

  const openAdd = () => { setEditing({ ...blank, id: `P-${Math.floor(1000 + Math.random() * 8999)}` }); setModalOpen(true) }
  const openEdit = (product: Product) => { setEditing({ ...product }); setModalOpen(true) }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!editing.name.trim() || editing.price <= 0 || editing.stock < 0) { addToast('Please enter a valid name, price and stock.', 'error'); return }
    if (products.some((p) => p.id === editing.id)) { updateProduct(editing); addToast('Product updated successfully.') }
    else { addProduct(editing); addToast('Product created successfully.') }
    setModalOpen(false)
  }

  const remove = (id: string) => { if (window.confirm('Delete this product?')) { deleteProduct(id); addToast('Product deleted.') } }

  return (
    <>
      <PageHeader title="Products" description={`${products.length} products in catalog.`} actions={<Button icon={<Plus size={17} />} onClick={openAdd}>Add product</Button>} />
      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row dark:border-slate-800">
          <div className="flex-1"><SearchInput value={search} onChange={(v) => setSearch(v)} placeholder="Search products..." /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'All' | ProductStatus)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"><option>All</option><option>Active</option><option>Draft</option><option>Out of stock</option></select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"><option value="newest">Newest</option><option value="name">Name</option><option value="price-high">Price high</option><option value="price-low">Price low</option></select>
        </div>
        {pagination.paginatedItems.length === 0 ? <EmptyState /> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950/50"><tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Price</th><th className="px-5 py-3">Stock</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody>{pagination.paginatedItems.map((product) => <tr key={product.id} className="border-t border-slate-100 dark:border-slate-800"><td className="px-5 py-3"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800">{product.image}</div><div><p className="font-medium">{product.name}</p><p className="text-xs text-slate-500">{product.id}</p></div></div></td><td className="px-5 py-3 text-slate-500">{product.category}</td><td className="px-5 py-3 font-medium">{formatCurrency(product.price)}</td><td className="px-5 py-3">{product.stock}</td><td className="px-5 py-3"><Badge value={product.status} /></td><td className="px-5 py-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => openEdit(product)} aria-label="Edit" /><Button variant="ghost" size="sm" icon={<Trash2 size={16} />} onClick={() => remove(product.id)} aria-label="Delete" /></div></td></tr>)}</tbody></table></div>}
        <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={pagination.goToPage} />
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={products.some((p) => p.id === editing.id) ? 'Edit product' : 'Add product'} description="All fields are stored in local Zustand state.">
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">Name<input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label>
          <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Category<select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"><option>Electronics</option><option>Fashion</option><option>Home</option><option>Accessories</option><option>Wellness</option></select></label><label className="block text-sm font-medium">Status<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as ProductStatus })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"><option>Active</option><option>Draft</option><option>Out of stock</option></select></label></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Price<input required min="0.01" type="number" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label><label className="block text-sm font-medium">Stock<input required min="0" type="number" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800" /></label></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit">Save product</Button></div>
        </form>
      </Modal>
    </>
  )
}