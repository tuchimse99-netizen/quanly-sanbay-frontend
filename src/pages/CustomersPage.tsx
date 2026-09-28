import { useState, useEffect } from 'react'
import { Search, Eye, X, Trash2, Plus, Edit } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { useAppStore } from '../store/useAppStore'

const translations = {
  en: {
    title: 'Customers',
    description: 'Customer profiles, activity and lifetime value.',
    searchPlaceholder: 'Search customers...',
    addCustomer: 'Add Customer',
    filterAll: 'All',
    filterActive: 'Active',
    filterInactive: 'Inactive',
    tableCustomer: 'Customer',
    tableOrders: 'Orders',
    tableTotalSpent: 'Total spent',
    tableStatus: 'Status',
    tableProfile: 'Profile',
    view: 'View',
    edit: 'Edit',
    delete: 'Delete',
    active: 'Active',
    inactive: 'Inactive',
    page: 'Page',
    of: 'of',
    previous: 'Previous',
    next: 'Next',
    joined: 'Joined',
    confirmDelete: 'Are you sure you want to delete this customer?',
    addModalTitle: 'Add New Customer',
    editModalTitle: 'Edit Customer',
    fullName: 'Full Name',
    email: 'Email Address',
    phone: 'Phone Number',
    ordersCount: 'Orders Count',
    totalSpentValue: 'Total Spent',
    status: 'Status',
    cancel: 'Cancel',
    save: 'Save Customer',
    update: 'Update Customer',
  },
  vi: {
    title: 'Khách hàng',
    description: 'Hồ sơ khách hàng, hoạt động và giá trị trọn đời.',
    searchPlaceholder: 'Tìm kiếm khách hàng...',
    addCustomer: 'Thêm khách hàng',
    filterAll: 'Tất cả',
    filterActive: 'Hoạt động',
    filterInactive: 'Không hoạt động',
    tableCustomer: 'Khách hàng',
    tableOrders: 'Đơn hàng',
    tableTotalSpent: 'Tổng chi tiêu',
    tableStatus: 'Trạng thái',
    tableProfile: 'Hồ sơ',
    view: 'Xem',
    edit: 'Sửa',
    delete: 'Xóa',
    active: 'Hoạt động',
    inactive: 'Không hoạt động',
    page: 'Trang',
    of: 'trong số',
    previous: 'Trước',
    next: 'Sau',
    joined: 'Tham gia ngày',
    confirmDelete: 'Bạn có chắc chắn muốn xóa khách hàng này không?',
    addModalTitle: 'Thêm khách hàng mới',
    editModalTitle: 'Chỉnh sửa thông tin khách hàng',
    fullName: 'Họ và tên',
    email: 'Địa chỉ Email',
    phone: 'Số điện thoại',
    ordersCount: 'Số lượng đơn hàng',
    totalSpentValue: 'Tổng chi tiêu',
    status: 'Trạng thái',
    cancel: 'Hủy',
    save: 'Lưu khách hàng',
    update: 'Cập nhật',
  }
}

export function CustomersPage() {
  const { language, addToast } = useAppStore()
  const lang = translations[language as 'en' | 'vi'] || translations.en

  const [customers, setCustomers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null)
  
  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  // Form state
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [orders, setOrders] = useState(0)
  const [totalSpent, setTotalSpent] = useState('$0.00')
  const [status, setStatus] = useState('Active')

  // Tải danh sách khách hàng từ MySQL
  const fetchCustomers = () => {
    fetch('http://localhost/quanly-log/php/get-customers.php', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setCustomers(data.data)
        }
      })
      .catch(err => console.error('Lỗi tải khách hàng:', err))
  }

  useEffect(() => {
    fetchCustomers()
  }, [])

  // Mở modal thêm mới
  const openAddModal = () => {
    setCurrentId(null)
    setName('')
    setEmail('')
    setPhone('')
    setOrders(0)
    setTotalSpent('$0.00')
    setStatus('Active')
    setIsAddModalOpen(true)
  }

  // Mở modal chỉnh sửa
  const openEditModal = (customer: any) => {
    setCurrentId(customer.id)
    setName(customer.name)
    setEmail(customer.email)
    setPhone(customer.phone || '')
    setOrders(customer.orders || 0)
    setTotalSpent(customer.total_spent || '$0.00')
    setStatus(customer.status || 'Active')
    setIsEditModalOpen(true)
  }

  // Xử lý Lưu / Thêm mới
  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    const endpoint = currentId ? 'http://localhost/quanly-log/php/update-customer.php' : 'http://localhost/quanly-log/php/add-customer.php'
    
    const payload = currentId 
      ? { id: currentId, name, email, phone, orders, total_spent: totalSpent, status }
      : { name, email, phone, status }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
      const result = await response.json()
      if (result.status === 'success') {
        addToast(currentId ? 'Cập nhật thành công!' : 'Thêm khách hàng thành công!')
        setIsAddModalOpen(false)
        setIsEditModalOpen(false)
        fetchCustomers()
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  // Xử lý xóa khách hàng
  const handleDelete = async (id: number) => {
    if (!window.confirm(lang.confirmDelete)) return

    try {
      const response = await fetch('http://localhost/quanly-log/php/delete-customer.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id })
      })
      const result = await response.json()
      if (result.status === 'success') {
        addToast('Xóa khách hàng thành công!')
        setSelectedCustomer(null)
        fetchCustomers()
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  const filteredCustomers = customers.filter((c: any) => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.email.toLowerCase().includes(searchTerm.toLowerCase())
    if (statusFilter === 'Active') return matchesSearch && c.status === 'Active'
    if (statusFilter === 'Inactive') return matchesSearch && c.status === 'Inactive'
    return matchesSearch
  })

  return (
    <>
      <div className="flex items-center justify-between">
        <PageHeader title={lang.title} description={lang.description} />
        <Button onClick={openAddModal} icon={<Plus size={18} />}>
          {lang.addCustomer}
        </Button>
      </div>
      
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 mt-5">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder={lang.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="All">{lang.filterAll}</option>
            <option value="Active">{lang.filterActive}</option>
            <option value="Inactive">{lang.filterInactive}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 dark:border-slate-800">
                <th className="py-3 px-4">{lang.tableCustomer}</th>
                <th className="py-3 px-4">{lang.tableOrders}</th>
                <th className="py-3 px-4">{lang.tableTotalSpent}</th>
                <th className="py-3 px-4">{lang.tableStatus}</th>
                <th className="py-3 px-4 text-right">{lang.tableProfile}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {filteredCustomers.map((customer: any) => (
                <tr key={customer.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 font-bold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                        {customer.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{customer.name}</p>
                        <p className="text-xs text-slate-500">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{customer.orders}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">{customer.total_spent}</td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      customer.status === 'Active' 
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' 
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {customer.status === 'Active' ? lang.active : lang.inactive}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button 
                        onClick={() => setSelectedCustomer(customer)}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                      >
                        <Eye size={16} /> {lang.view}
                      </button>
                      <button 
                        onClick={() => openEditModal(customer)}
                        className="inline-flex items-center gap-1 text-sm font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
                      >
                        <Edit size={16} /> {lang.edit}
                      </button>
                      <button 
                        onClick={() => handleDelete(customer.id)}
                        className="inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
                      >
                        <Trash2 size={16} /> {lang.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thêm / Sửa Khách Hàng */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                {currentId ? lang.editModalTitle : lang.addModalTitle}
              </h3>
              <button onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{lang.fullName}</label>
                <input 
                  type="text" 
                  required
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.email}</label>
                <input 
                  type="email" 
                  required
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.phone}</label>
                <input 
                  type="text" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              
              {/* Nếu là sửa, cho phép tùy chỉnh cả orders và total spent */}
              {currentId && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">{lang.ordersCount}</label>
                    <input 
                      type="number" 
                      value={orders} 
                      onChange={(e) => setOrders(Number(e.target.value))} 
                      className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{lang.totalSpentValue}</label>
                    <input 
                      type="text" 
                      value={totalSpent} 
                      onChange={(e) => setTotalSpent(e.target.value)} 
                      className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">{lang.status}</label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="Active">{lang.active}</option>
                  <option value="Inactive">{lang.inactive}</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} 
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {lang.cancel}
                </button>
                <Button type="submit">{currentId ? lang.update : lang.save}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem chi tiết khách hàng */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">{selectedCustomer.name}</h3>
              <button onClick={() => setSelectedCustomer(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <div className="py-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-xl font-bold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                    {selectedCustomer.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{selectedCustomer.name}</p>
                    <p className="text-sm text-slate-500">{selectedCustomer.email}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedCustomer.phone || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      const cust = selectedCustomer;
                      setSelectedCustomer(null);
                      openEditModal(cust);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-50 text-amber-600 text-sm font-medium hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 transition-colors"
                  >
                    <Edit size={16} /> {lang.edit}
                  </button>
                  <button 
                    onClick={() => handleDelete(selectedCustomer.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-sm font-medium hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 transition-colors"
                  >
                    <Trash2 size={16} /> {lang.delete}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl border border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500 font-medium">{lang.tableOrders}</p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{selectedCustomer.orders}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-xs text-slate-500 font-medium">{lang.tableTotalSpent}</p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{selectedCustomer.total_spent}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 pt-2">{lang.joined}: {selectedCustomer.joined_date}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}