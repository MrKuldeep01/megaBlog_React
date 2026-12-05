import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Local dev: forward /api to the Express server (`npm run dev:server`).
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
