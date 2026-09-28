import { useState, useEffect } from 'react'
import { Search, Eye, X, Plus, Trash2, Pencil } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/common/Button'
import { useAppStore } from '../store/useAppStore'

// --- OOP: Model & Type Definitions ---
export interface Order {
  id: number
  order_code: string
  customer_name: string
  email: string
  order_date: string
  total: string
  status: string
}

export interface OrderFormData {
  customer_name: string
  email: string
  total: string
  status: string
}

// --- OOP: Service Layer (Encapsulates API Calls) ---
class OrderService {
  private baseUrl = 'http://localhost/quanly-log/php'

  async fetchOrders(): Promise<Order[]> {
    const res = await fetch(`${this.baseUrl}/get-orders.php`, { credentials: 'include' })
    const data = await res.json()
    if (data.status === 'success' && Array.isArray(data.data)) {
      return data.data
    }
    return []
  }

  async updateStatus(id: number, status: string) {
    const res = await fetch(`${this.baseUrl}/update-order-status.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id, status })
    })
    return res.json()
  }

  async createOrder(formData: OrderFormData) {
    const res = await fetch(`${this.baseUrl}/add-order.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(formData)
    })
    return res.json()
  }

  async updateOrder(id: number, formData: OrderFormData) {
    const res = await fetch(`${this.baseUrl}/update-order.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id, ...formData })
    })
    return res.json()
  }

  async deleteOrder(id: number) {
    const res = await fetch(`${this.baseUrl}/delete-order.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id })
    })
    return res.json()
  }
}

const orderService = new OrderService()

// --- Multi-language Translations ---
const translations = {
  en: {
    title: 'Orders',
    description: 'Track and manage store orders.',
    searchPlaceholder: 'Search orders...',
    addOrder: 'Add Order',
    tableId: 'Order ID',
    tableCustomer: 'Customer',
    tableDate: 'Date',
    tableTotal: 'Total',
    tableStatus: 'Status',
    tableAction: 'Action',
    view: 'View',
    edit: 'Edit',
    delete: 'Delete',
    statusCompleted: 'Completed',
    statusProcessing: 'Processing',
    statusPending: 'Pending',
    orderDetails: 'Order Details',
    modalTitle: 'Add New Order',
    editModalTitle: 'Edit Order',
    customerName: 'Customer Name',
    email: 'Email Address',
    totalAmount: 'Total Amount',
    status: 'Status',
    cancel: 'Cancel',
    save: 'Save Order',
    updateOrder: 'Update Order',
    confirmDelete: 'Are you sure you want to delete this order?',
  },
  vi: {
    title: 'Đơn hàng',
    description: 'Theo dõi và quản lý các đơn hàng của cửa hàng.',
    searchPlaceholder: 'Tìm kiếm đơn hàng...',
    addOrder: 'Thêm đơn hàng',
    tableId: 'Mã đơn',
    tableCustomer: 'Khách hàng',
    tableDate: 'Ngày đặt',
    tableTotal: 'Tổng tiền',
    tableStatus: 'Trạng thái',
    tableAction: 'Thao tác',
    view: 'Xem',
    edit: 'Sửa',
    delete: 'Xóa',
    statusCompleted: 'Hoàn thành',
    statusProcessing: 'Đang xử lý',
    statusPending: 'Chờ xử lý',
    orderDetails: 'Chi tiết đơn hàng',
    modalTitle: 'Thêm đơn hàng mới',
    editModalTitle: 'Chỉnh sửa đơn hàng',
    customerName: 'Tên khách hàng',
    email: 'Địa chỉ Email',
    totalAmount: 'Tổng tiền (Ví dụ: $150.00)',
    status: 'Trạng thái',
    cancel: 'Hủy',
    save: 'Lưu đơn hàng',
    updateOrder: 'Cập nhật đơn hàng',
    confirmDelete: 'Bạn có chắc chắn muốn xóa đơn hàng này không?',
  }
}

export function OrdersPage() {
  const { language, addToast } = useAppStore()
  const lang = translations[language as 'en' | 'vi'] || translations.en

  const [orders, setOrders] = useState<Order[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  // Form state thêm đơn hàng
  const [customerName, setCustomerName] = useState('')
  const [email, setEmail] = useState('')
  const [total, setTotal] = useState('')
  const [status, setStatus] = useState('Pending')

  // Form state chỉnh sửa đơn hàng
  const [editCustomerName, setEditCustomerName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editTotal, setEditTotal] = useState('')
  const [editStatus, setEditStatus] = useState('Pending')

  // Tải danh sách đơn hàng từ MySQL
  const fetchOrders = async () => {
    try {
      const data = await orderService.fetchOrders()
      setOrders(data)
    } catch (err) {
      console.error('Lỗi tải đơn hàng:', err)
      setOrders([])
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // Xử lý thay đổi trạng thái trực tiếp
  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      const result = await orderService.updateStatus(id, newStatus)
      if (result.status === 'success') {
        addToast('Cập nhật trạng thái thành công!')
        fetchOrders()
        if (selectedOrder && selectedOrder.id === id) {
          setSelectedOrder({ ...selectedOrder, status: newStatus })
        }
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  // Xử lý thêm đơn hàng mới
  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const result = await orderService.createOrder({
        customer_name: customerName,
        email: email,
        total: total,
        status: status
      })
      if (result.status === 'success') {
        addToast('Thêm đơn hàng thành công!')
        setIsAddModalOpen(false)
        setCustomerName('')
        setEmail('')
        setTotal('')
        setStatus('Pending')
        fetchOrders()
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  // Mở modal sửa đơn hàng
  const handleOpenEditModal = (order: Order) => {
    setEditingOrder(order)
    setEditCustomerName(order.customer_name)
    setEditEmail(order.email)
    setEditTotal(order.total)
    setEditStatus(order.status)
  }

  // Xử lý cập nhật thông tin đơn hàng
  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOrder) return
    try {
      const result = await orderService.updateOrder(editingOrder.id, {
        customer_name: editCustomerName,
        email: editEmail,
        total: editTotal,
        status: editStatus
      })
      if (result.status === 'success') {
        addToast('Cập nhật đơn hàng thành công!')
        setEditingOrder(null)
        fetchOrders()
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  // Xử lý xóa đơn hàng
  const handleDelete = async (id: number) => {
    if (!window.confirm(lang.confirmDelete)) return

    try {
      const result = await orderService.deleteOrder(id)
      if (result.status === 'success') {
        addToast('Xóa đơn hàng thành công!')
        setSelectedOrder(null)
        fetchOrders()
      } else {
        addToast('Lỗi: ' + result.message)
      }
    } catch (error) {
      addToast('Không thể kết nối đến server.')
    }
  }

  const filteredOrders = orders.filter((o: Order) => 
    (o.order_code && o.order_code.toLowerCase().includes(searchTerm.toLowerCase())) || 
    (o.customer_name && o.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (o.email && o.email.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <>
      <div className="flex items-center justify-between">
        <PageHeader title={lang.title} description={lang.description} />
        <Button onClick={() => setIsAddModalOpen(true)} icon={<Plus size={18} />}>
          {lang.addOrder}
        </Button>
      </div>
      
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 mt-5">
        <div className="mb-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder={lang.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 dark:border-slate-800">
                <th className="py-3 px-4">{lang.tableId}</th>
                <th className="py-3 px-4">{lang.tableCustomer}</th>
                <th className="py-3 px-4">{lang.tableDate}</th>
                <th className="py-3 px-4">{lang.tableTotal}</th>
                <th className="py-3 px-4">{lang.tableStatus}</th>
                <th className="py-3 px-4 text-right">{lang.tableAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order: Order) => (
                  <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">{order.order_code}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-slate-500">{order.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">{order.order_date}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">{order.total}</td>
                    <td className="py-3.5 px-4">
                      {/* Cho phép chọn đổi trạng thái ngay tại bảng */}
                      <select 
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className={`text-xs font-medium rounded-full px-3 py-1 border-0 cursor-pointer ${
                          order.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' :
                          order.status === 'Processing' ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400' :
                          'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <option value="Pending">{lang.statusPending}</option>
                        <option value="Processing">{lang.statusProcessing}</option>
                        <option value="Completed">{lang.statusCompleted}</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button 
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                        >
                          <Eye size={16} /> {lang.view}
                        </button>
                        <button 
                          onClick={() => handleOpenEditModal(order)}
                          className="inline-flex items-center gap-1 text-sm font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
                        >
                          <Pencil size={16} /> {lang.edit}
                        </button>
                        <button 
                          onClick={() => handleDelete(order.id)}
                          className="inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
                        >
                          <Trash2 size={16} /> {lang.delete}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">
                    {language === 'vi' ? 'Không có đơn hàng nào' : 'No orders found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thêm Đơn Hàng */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">{lang.modalTitle}</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddOrder} className="py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{lang.customerName}</label>
                <input 
                  type="text" 
                  required
                  value={customerName} 
                  onChange={(e) => setCustomerName(e.target.value)} 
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
                <label className="block text-sm font-medium mb-1">{lang.totalAmount}</label>
                <input 
                  type="text" 
                  required
                  value={total} 
                  onChange={(e) => setTotal(e.target.value)} 
                  placeholder="$150.00"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.status}</label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="Pending">{lang.statusPending}</option>
                  <option value="Processing">{lang.statusProcessing}</option>
                  <option value="Completed">{lang.statusCompleted}</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {lang.cancel}
                </button>
                <Button type="submit">{lang.save}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Đơn Hàng */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">{lang.editModalTitle}: {editingOrder.order_code}</h3>
              <button onClick={() => setEditingOrder(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateOrder} className="py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{lang.customerName}</label>
                <input 
                  type="text" 
                  required
                  value={editCustomerName} 
                  onChange={(e) => setEditCustomerName(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.email}</label>
                <input 
                  type="email" 
                  required
                  value={editEmail} 
                  onChange={(e) => setEditEmail(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.totalAmount}</label>
                <input 
                  type="text" 
                  required
                  value={editTotal} 
                  onChange={(e) => setEditTotal(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{lang.status}</label>
                <select 
                  value={editStatus} 
                  onChange={(e) => setEditStatus(e.target.value)} 
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="Pending">{lang.statusPending}</option>
                  <option value="Processing">{lang.statusProcessing}</option>
                  <option value="Completed">{lang.statusCompleted}</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setEditingOrder(null)} 
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {lang.cancel}
                </button>
                <Button type="submit">{lang.updateOrder}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem chi tiết đơn hàng */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">{lang.orderDetails}: {selectedOrder.order_code}</h3>
              <button onClick={() => setSelectedOrder(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X size={20} />
              </button>
            </div>
            <div className="py-5 space-y-4 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="text-slate-500">{lang.tableCustomer}:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedOrder.customer_name} ({selectedOrder.email})</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="text-slate-500">{lang.tableDate}:</span>
                <span className="font-medium text-slate-900 dark:text-white">{selectedOrder.order_date}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="text-slate-500">{lang.tableStatus}:</span>
                <select 
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                  className="text-xs font-medium rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Pending">{lang.statusPending}</option>
                  <option value="Processing">{lang.statusProcessing}</option>
                  <option value="Completed">{lang.statusCompleted}</option>
                </select>
              </div>
              <div className="flex justify-between items-center pt-2">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{lang.tableTotal}: </span>
                  <span className="text-lg font-bold text-brand-600 dark:text-brand-400">{selectedOrder.total}</span>
                </div>
                <button 
                  onClick={() => handleDelete(selectedOrder.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-sm font-medium hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 transition-colors"
                >
                  <Trash2 size={16} /> {lang.delete}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}