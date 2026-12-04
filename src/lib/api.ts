import axios, { type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    skipCache?: boolean
  }
}

// shortcut: sessionStorage tokens are exposed to same-origin XSS; upgrade to HttpOnly cookies when API can share the frontend origin.
export const ACCESS_TOKEN_KEY = 'airport_access_token'
export const CUSTOMER_ACCESS_TOKEN_KEY = 'airport_customer_access_token'

const GET_CACHE_TTL_MS = 45_000
const getResponseCache = new Map<string, {
  expiresAt: number
  response: Pick<AxiosResponse, 'data' | 'status' | 'statusText' | 'headers'>
}>()
const cachedRequests = new WeakSet<InternalAxiosRequestConfig>()

function isCacheableGet(config: InternalAxiosRequestConfig): boolean {
  const endpoint = (config.url ?? '').split('?')[0].split('/').pop()
  return config.method?.toLowerCase() === 'get'
    && endpoint !== 'auth_api.php'
    && endpoint !== 'customer_auth_api.php'
    && endpoint !== 'public_booking_api.php'
    && !/[?&]seat_map(?:=|&|$)/.test(config.url ?? '')
}

function getRequestCacheKey(config: InternalAxiosRequestConfig): string {
  return [
    config.baseURL ?? '',
    config.url ?? '',
    JSON.stringify(config.params ?? {}),
    config.headers.get('Authorization') ?? '',
  ].join('|')
}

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

  if (isCacheableGet(config) && !config.skipCache) {
    const cacheKey = getRequestCacheKey(config)
    const cached = getResponseCache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      cachedRequests.add(config)
      const cachedAdapter: AxiosAdapter = async (cachedConfig) => ({
        ...cached.response,
        config: cachedConfig,
      })
      config.adapter = cachedAdapter
    } else if (cached) {
      getResponseCache.delete(cacheKey)
    }
  }

  return config
})

api.interceptors.response.use((response) => {
  if (response.config.method?.toLowerCase() === 'get') {
    if (isCacheableGet(response.config) && !cachedRequests.has(response.config)) {
      getResponseCache.set(getRequestCacheKey(response.config), {
        expiresAt: Date.now() + GET_CACHE_TTL_MS,
        response: {
          data: response.data,
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        },
      })
    }
  } else {
    getResponseCache.clear()
  }
  return response
})