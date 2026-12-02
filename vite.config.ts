import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const stagingTarget = env.DEV_BACKEND_TARGET

  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    server: {
      proxy: {
        '/quanly_sanbay': {
          target: stagingTarget || 'http://localhost',
          ...(stagingTarget
            ? { rewrite: (path: string) => path.replace(/^\/quanly_sanbay/, '') }
            : {}),
        },
      },
    },
  }
})
