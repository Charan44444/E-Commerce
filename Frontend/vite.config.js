import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development the React app calls /api/... on its own origin and Vite
// forwards it to the backend, so the session cookie works with no CORS setup.
const backend = process.env.VITE_BACKEND_URL || 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': backend,
      '/uploads': backend,
    },
  },
})
