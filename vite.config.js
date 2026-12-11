import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The local central server (odak-server). The development server forwards
// /api to it, so the browser sees one origin and sends the session and CSRF
// cookies with every request.
const serverUrl = process.env.ODAK_SERVER_URL ?? 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: serverUrl },
    },
  },
  build: {
    // ECharts (about 500 kB) is its own chunk, loaded only with the overview chart.
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    restoreMocks: true,
  },
})
