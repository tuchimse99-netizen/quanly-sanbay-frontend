import axios from 'axios'

// shortcut: sessionStorage tokens are exposed to same-origin XSS; upgrade to HttpOnly cookies when API can share the frontend origin.
export const ACCESS_TOKEN_KEY = 'airport_access_token'
export const CUSTOMER_ACCESS_TOKEN_KEY = 'airport_customer_access_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
    || (import.meta.env.DEV
      ? '/quanly_sanbay/api'
      : 'https://quanly-sanbay-backend-production.up.railway.app/api'),
  timeout: 60000,
  withCredentials: false,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const url = config.url ?? ''
  const customerAuthAction = new URLSearchParams(url.split('?')[1] ?? '').get('action')
    ?? config.params?.action
  const isCustomerAccountAdminRequest = url.includes('customer_auth_api.php')
    && ['admin_list', 'admin_count', 'admin_detail', 'admin_status'].includes(String(customerAuthAction ?? ''))
  const isBookingManagementRequest = /[?&]manage=1(?:&|$)/.test(url)
    || config.params?.manage === '1'
    || config.params?.manage === 1
  const isCustomerRequest = (url.includes('customer_auth_api.php') && !isCustomerAccountAdminRequest)
    || (url.includes('public_booking_api.php') && !isBookingManagementRequest)
  const token = isCustomerRequest
    ? sessionStorage.getItem(CUSTOMER_ACCESS_TOKEN_KEY)
    : sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})