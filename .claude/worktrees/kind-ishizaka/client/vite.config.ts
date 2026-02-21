import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true, credentials: true },
      '/auth': { target: 'http://localhost:3000', changeOrigin: true, credentials: true },
      '/rsvp': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
