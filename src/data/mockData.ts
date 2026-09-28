import type { Category, Customer, Message, Order, Product, RevenuePoint } from '../types'

export const products: Product[] = [
  { id: 'P-1001', name: 'Aurora Headphones', category: 'Electronics', price: 129, stock: 42, status: 'Active', sales: 318, image: '🎧', createdAt: '2026-08-14' },
  { id: 'P-1002', name: 'Cloud Sneakers', category: 'Fashion', price: 89, stock: 18, status: 'Active', sales: 241, image: '👟', createdAt: '2026-08-18' },
  { id: 'P-1003', name: 'Luma Desk Lamp', category: 'Home', price: 54, stock: 0, status: 'Out of stock', sales: 192, image: '💡', createdAt: '2026-08-22' },
  { id: 'P-1004', name: 'Terra Backpack', category: 'Accessories', price: 74, stock: 31, status: 'Active', sales: 167, image: '🎒', createdAt: '2026-08-27' },
  { id: 'P-1005', name: 'Pulse Smartwatch', category: 'Electronics', price: 199, stock: 12, status: 'Active', sales: 154, image: '⌚', createdAt: '2026-09-02' },
  { id: 'P-1006', name: 'Mono Hoodie', category: 'Fashion', price: 65, stock: 25, status: 'Draft', sales: 98, image: '🧥', createdAt: '2026-09-04' },
  { id: 'P-1007', name: 'Nordic Chair', category: 'Home', price: 179, stock: 7, status: 'Active', sales: 76, image: '🪑', createdAt: '2026-09-07' },
  { id: 'P-1008', name: 'Orbit Bottle', category: 'Accessories', price: 32, stock: 64, status: 'Active', sales: 72, image: '🥤', createdAt: '2026-09-09' },
  { id: 'P-1009', name: 'Pixel Keyboard', category: 'Electronics', price: 109, stock: 21, status: 'Active', sales: 68, image: '⌨️', createdAt: '2026-09-10' },
  { id: 'P-1010', name: 'Daily Tote', category: 'Fashion', price: 48, stock: 44, status: 'Active', sales: 63, image: '👜', createdAt: '2026-09-12' },
]

export const categories: Category[] = [
  { id: 'C-01', name: 'Electronics', description: 'Devices and smart accessories', products: 3, status: 'Active' },
  { id: 'C-02', name: 'Fashion', description: 'Clothing, footwear and bags', products: 3, status: 'Active' },
  { id: 'C-03', name: 'Home', description: 'Furniture and home essentials', products: 2, status: 'Active' },
  { id: 'C-04', name: 'Accessories', description: 'Everyday lifestyle accessories', products: 2, status: 'Active' },
  { id: 'C-05', name: 'Wellness', description: 'Wellness and self-care products', products: 0, status: 'Inactive' },
]

export const orders: Order[] = [
  { id: '#10482', customer: 'Olivia Martin', email: 'olivia@example.com', date: '2026-09-25', total: 318, status: 'Delivered', items: 3 },
  { id: '#10481', customer: 'Ethan Walker', email: 'ethan@example.com', date: '2026-09-25', total: 129, status: 'Processing', items: 1 },
  { id: '#10480', customer: 'Sophia Lee', email: 'sophia@example.com', date: '2026-09-24', total: 252, status: 'Shipped', items: 3 },
  { id: '#10479', customer: 'Noah Brown', email: 'noah@example.com', date: '2026-09-24', total: 89, status: 'Pending', items: 1 },
  { id: '#10478', customer: 'Mia Wilson', email: 'mia@example.com', date: '2026-09-23', total: 199, status: 'Delivered', items: 1 },
  { id: '#10477', customer: 'Liam Davis', email: 'liam@example.com', date: '2026-09-23', total: 361, status: 'Cancelled', items: 4 },
  { id: '#10476', customer: 'Ava Miller', email: 'ava@example.com', date: '2026-09-22', total: 143, status: 'Delivered', items: 2 },
  { id: '#10475', customer: 'James Taylor', email: 'james@example.com', date: '2026-09-21', total: 74, status: 'Processing', items: 1 },
  { id: '#10474', customer: 'Isabella Anderson', email: 'isabella@example.com', date: '2026-09-20', total: 508, status: 'Delivered', items: 5 },
  { id: '#10473', customer: 'Lucas Thomas', email: 'lucas@example.com', date: '2026-09-19', total: 109, status: 'Shipped', items: 1 },
  { id: '#10472', customer: 'Emma Jackson', email: 'emma@example.com', date: '2026-09-18', total: 96, status: 'Delivered', items: 2 },
  { id: '#10471', customer: 'Benjamin White', email: 'benjamin@example.com', date: '2026-09-17', total: 177, status: 'Pending', items: 2 },
]

export const customers: Customer[] = [
  { id: 'CU-001', name: 'Olivia Martin', email: 'olivia@example.com', phone: '+1 202 555 0101', orders: 18, spent: 2840, status: 'Active', joined: '2025-11-12', avatar: 'OM' },
  { id: 'CU-002', name: 'Ethan Walker', email: 'ethan@example.com', phone: '+1 202 555 0102', orders: 12, spent: 1960, status: 'Active', joined: '2026-01-08', avatar: 'EW' },
  { id: 'CU-003', name: 'Sophia Lee', email: 'sophia@example.com', phone: '+1 202 555 0103', orders: 9, spent: 1548, status: 'Active', joined: '2026-02-14', avatar: 'SL' },
  { id: 'CU-004', name: 'Noah Brown', email: 'noah@example.com', phone: '+1 202 555 0104', orders: 5, spent: 620, status: 'Inactive', joined: '2026-03-22', avatar: 'NB' },
  { id: 'CU-005', name: 'Mia Wilson', email: 'mia@example.com', phone: '+1 202 555 0105', orders: 14, spent: 2230, status: 'Active', joined: '2025-12-18', avatar: 'MW' },
  { id: 'CU-006', name: 'Liam Davis', email: 'liam@example.com', phone: '+1 202 555 0106', orders: 7, spent: 940, status: 'Active', joined: '2026-04-03', avatar: 'LD' },
  { id: 'CU-007', name: 'Ava Miller', email: 'ava@example.com', phone: '+1 202 555 0107', orders: 21, spent: 3410, status: 'Active', joined: '2025-10-05', avatar: 'AM' },
  { id: 'CU-008', name: 'James Taylor', email: 'james@example.com', phone: '+1 202 555 0108', orders: 3, spent: 312, status: 'Inactive', joined: '2026-05-12', avatar: 'JT' },
  { id: 'CU-009', name: 'Isabella Anderson', email: 'isabella@example.com', phone: '+1 202 555 0109', orders: 16, spent: 3188, status: 'Active', joined: '2025-09-21', avatar: 'IA' },
  { id: 'CU-010', name: 'Lucas Thomas', email: 'lucas@example.com', phone: '+1 202 555 0110', orders: 8, spent: 1190, status: 'Active', joined: '2026-06-01', avatar: 'LT' },
]

export const messages: Message[] = [
  { id: 'M-1', name: 'Olivia Martin', subject: 'Order question', preview: 'Hi, could you tell me when my order will arrive?', time: '8m', unread: true, avatar: 'OM' },
  { id: 'M-2', name: 'Ethan Walker', subject: 'Refund request', preview: 'I would like to ask about the refund status.', time: '32m', unread: true, avatar: 'EW' },
  { id: 'M-3', name: 'Sophia Lee', subject: 'Product feedback', preview: 'The new smartwatch is great. One small suggestion...', time: '1h', unread: false, avatar: 'SL' },
  { id: 'M-4', name: 'Mia Wilson', subject: 'Shipping address', preview: 'Can I update my shipping address before dispatch?', time: '3h', unread: false, avatar: 'MW' },
]

export const revenueData: RevenuePoint[] = [
  { label: 'Sep 1', revenue: 3200, orders: 31 },
  { label: 'Sep 4', revenue: 4800, orders: 44 },
  { label: 'Sep 7', revenue: 4100, orders: 39 },
  { label: 'Sep 10', revenue: 6200, orders: 56 },
  { label: 'Sep 13', revenue: 5900, orders: 51 },
  { label: 'Sep 16', revenue: 7600, orders: 67 },
  { label: 'Sep 19', revenue: 6900, orders: 61 },
  { label: 'Sep 22', revenue: 8200, orders: 74 },
  { label: 'Sep 25', revenue: 9100, orders: 82 },
]

export const analyticsRevenue = [
  { label: 'Jan', revenue: 38000, orders: 410 },
  { label: 'Feb', revenue: 42000, orders: 455 },
  { label: 'Mar', revenue: 46500, orders: 492 },
  { label: 'Apr', revenue: 51200, orders: 540 },
  { label: 'May', revenue: 48700, orders: 516 },
  { label: 'Jun', revenue: 58400, orders: 604 },
  { label: 'Jul', revenue: 61200, orders: 628 },
  { label: 'Aug', revenue: 69400, orders: 711 },
  { label: 'Sep', revenue: 74200, orders: 758 },
]

export const customerGrowth = [
  { label: 'Jan', customers: 120 },
  { label: 'Feb', customers: 155 },
  { label: 'Mar', customers: 183 },
  { label: 'Apr', customers: 210 },
  { label: 'May', customers: 252 },
  { label: 'Jun', customers: 301 },
  { label: 'Jul', customers: 338 },
  { label: 'Aug', customers: 382 },
  { label: 'Sep', customers: 431 },
]

export const categorySales = [
  { name: 'Electronics', value: 38 },
  { name: 'Fashion', value: 27 },
  { name: 'Home', value: 19 },
  { name: 'Accessories', value: 16 },
]

export const orderStatusData = [
  { name: 'Delivered', value: 54 },
  { name: 'Processing', value: 18 },
  { name: 'Shipped', value: 15 },
  { name: 'Pending', value: 9 },
  { name: 'Cancelled', value: 4 },
]
