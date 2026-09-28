export type ThemeMode = 'light' | 'dark'

export type ProductStatus = 'Active' | 'Draft' | 'Out of stock'
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
export type CustomerStatus = 'Active' | 'Inactive'
export type CategoryStatus = 'Active' | 'Inactive'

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

export interface Category {
  id: string
  name: string
  description: string
  products: number
  status: CategoryStatus
}

export interface Order {
  id: string
  customer: string
  email: string
  date: string
  total: number
  status: OrderStatus
  items: number
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  orders: number
  spent: number
  status: CustomerStatus
  joined: string
  avatar: string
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
  orders: number
}

export interface ToastItem {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}
