import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/projects/dynamic-websites/novamart/',
  publicDir: false,
  build: { rollupOptions: { input: 'app.html' } },
  plugins: [react(), tailwindcss()],
})
