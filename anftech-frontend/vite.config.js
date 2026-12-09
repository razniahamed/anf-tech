import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev server proxies /api and /uploads to the Spring Boot API, so the browser sees one origin
// (session cookie + CSRF cookie work without CORS). Override the target in .env.development.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8080'
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target, changeOrigin: false },
        '/uploads': { target, changeOrigin: false },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (/[\\/](recharts|d3-|victory)/.test(id)) return 'charts'
            if (/[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) return 'react'
            return undefined
          },
        },
      },
    },
  }
})
