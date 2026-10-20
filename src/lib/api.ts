import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
    ?? (import.meta.env.DEV ? '/quanly_sanbay/api' : 'http://localhost/quanly_sanbay/api'),
  timeout: 10000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})