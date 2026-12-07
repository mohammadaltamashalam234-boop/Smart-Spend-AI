import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' }  /* 127.0.0.1, not localhost: Node 17+ on Windows may resolve localhost to ::1 */ },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js', css: false },
})
