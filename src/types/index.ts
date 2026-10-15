export type ThemeMode = 'light' | 'dark'

export type FlightStatus = 'Dung gio' | 'Hoan' | 'Huy'
export type GateStatus = 'San sang' | 'Dang su dung' | 'Bao tri'
export type TicketStatus = 'Da dat' | 'Da check-in' | 'Da huy'
export type PassengerStatus = 'Active' | 'Inactive'

// 1. Quản lý chuyến bay (khớp cấu trúc bảng chuyenbay)
export interface Flight {
  id: number
  ma_chuyenbay: string
  hang_hang_khong: string
  diem_di: string
  diem_den: string
  gio_khoihanh: string
  gio_hacanh: string
  ma_cong: string | null
  ma_duong_bang: string | null
  trang_thai: FlightStatus
}

// 2. Quản lý Hạ tầng - Cổng sân bay (Thay thế Category)
export interface Gate {
  id: number
  ma_cong: string
  ten_cong: string
  trang_thai: GateStatus
  flight_count: number
  upcoming_flight_count: number
}

export interface Runway {
  id: number
  ma_duong_bang: string
  ten_duong_bang: string
  trang_thai: 'San sang' | 'Bao tri'
  flight_count: number
  upcoming_flight_count: number
}

// 3. Quản lý Vé máy bay (Thay thế Order)
export interface Ticket {
  id: number
  ma_ve: string
  ma_dat_cho: string
  ma_chuyenbay: string
  ma_hk: string
  ho_ten: string
  so_ghe: string
  gia_ve: number
  trang_thai: TicketStatus
  ngay_dat: string | null
  gio_checkin: string | null
  diem_di: string
  diem_den: string
  gio_khoihanh: string
  ma_cong: string | null
}

// 4. Quản lý Hành khách
export interface Passenger {
  id: number
  ma_hk: string
  ho_ten: string
  cccd_passport: string
  quoc_tich: string | null
  so_dien_thoai: string | null
  email: string | null
  trang_thai: PassengerStatus
  ticket_count: number
}

export interface Message {
  id: string
  name: string
  subject: string
  preview: string
  time: string
  unread: boolean
  avatar: string
}

export interface RevenuePoint {
  label: string
  revenue: number
  flights?: number
  orders?: number
}

export interface ToastItem {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}
// Bổ sung lại để tương thích với trang Products hiện tại
export type ProductStatus = 'Active' | 'Draft' | 'Out of stock'

export interface Product {
  id: string
  name: string
  category: string
  price: number
  stock: number
  status: ProductStatus
  sales: number
  image: string
  createdAt: string
}

export type CategoryStatus = 'Active' | 'Inactive'

export interface Category {
  id: string
  name: string
  description: string
  products: number
  status: CategoryStatus
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  orders: number
  spent: number
  status: 'Active' | 'Inactive'
  joined: string
  avatar: string
}

export interface Order {
  id: string
  customer: string
  email: string
  date: string
  total: number
  status: string
  items: number
}