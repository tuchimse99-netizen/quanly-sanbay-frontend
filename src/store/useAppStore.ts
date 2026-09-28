import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Category, Customer, Product, ThemeMode, ToastItem } from '../types'
import { categories as initialCategories, customers as initialCustomers, products as initialProducts } from '../data/mockData'

interface AppState {
  theme: ThemeMode
  sidebarCollapsed: boolean
  mobileMenuOpen: boolean
  products: Product[]
  categories: Category[]
  customers: Customer[]
  toasts: ToastItem[]
  language: 'en' | 'vi'
  toggleTheme: () => void
  setTheme: (theme: ThemeMode) => void
  toggleSidebar: () => void
  setMobileMenuOpen: (open: boolean) => void
  toggleLanguage: () => void
  addProduct: (product: Product) => void
  updateProduct: (product: Product) => void
  deleteProduct: (id: string) => void
  addCategory: (category: Category) => void
  updateCategory: (category: Category) => void
  deleteCategory: (id: string) => void
  addCustomer: (customer: Customer) => void
  updateCustomer: (customer: Customer) => void
  deleteCustomer: (id: string) => void
  addToast: (message: string, type?: ToastItem['type']) => void
  removeToast: (id: string) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      language: 'en',
      products: initialProducts,
      categories: initialCategories,
      customers: initialCustomers,
      toasts: [],
      toggleTheme: () => set((state) => {
        const nextTheme = state.theme === 'light' ? 'dark' : 'light'
        document.documentElement.classList.toggle('dark', nextTheme === 'dark')
        return { theme: nextTheme }
      }),
      setTheme: (theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        set({ theme })
      },
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      toggleLanguage: () => set((state) => ({ language: state.language === 'en' ? 'vi' : 'en' })),
      addProduct: (product) => set((state) => ({ products: [product, ...state.products] })),
      updateProduct: (product) => set((state) => ({ products: state.products.map((item) => item.id === product.id ? product : item) })),
      deleteProduct: (id) => set((state) => ({ products: state.products.filter((item) => item.id !== id) })),
      addCategory: (category) => set((state) => ({ categories: [category, ...state.categories] })),
      updateCategory: (category) => set((state) => ({ categories: state.categories.map((item) => item.id === category.id ? category : item) })),
      deleteCategory: (id) => set((state) => ({ categories: state.categories.filter((item) => item.id !== id) })),
      addCustomer: (customer) => set((state) => ({ customers: [customer, ...state.customers] })),
      updateCustomer: (customer) => set((state) => ({ customers: state.customers.map((item) => item.id === customer.id ? customer : item) })),
      deleteCustomer: (id) => set((state) => ({ customers: state.customers.filter((item) => item.id !== id) })),
      addToast: (message, type = 'success') => {
        const id = crypto.randomUUID()
        set((state) => ({ toasts: [...state.toasts, { id, message, type }] }))
        window.setTimeout(() => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })), 3200)
      },
      removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
    }),
    {
      name: 'nova-admin-store',
      partialize: (state) => ({ 
        theme: state.theme, 
        language: state.language, 
        sidebarCollapsed: state.sidebarCollapsed, 
        products: state.products, 
        categories: state.categories, 
        customers: state.customers 
      }),
      // Đồng bộ class .dark ngay khi khôi phục dữ liệu từ LocalStorage
      onRehydrateStorage: () => (state) => {
        if (state?.theme === 'dark') {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      },
    },
  ),
)