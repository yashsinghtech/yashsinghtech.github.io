import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const base = process.env.VITE_BASE_PATH || '/projects/dynamic-websites/novamart/'

function devEntryMiddleware(): Plugin {
  return {
    name: 'novamart-dev-entry',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url) {
          const [pathname, search = ''] = req.url.split('?')
          const trimmedBase = base.endsWith('/') ? base.slice(0, -1) : base
          if (pathname === base || pathname === trimmedBase || pathname === '/') {
            req.url = `${base}app.html${search ? `?${search}` : ''}`
          }
        }
        next()
      })
    },
  }
}

export default defineConfig({
  base,
  publicDir: false,
  build: {
    rollupOptions: {
      input: 'app.html',
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts'
          if (id.includes('@supabase')) return 'vendor-supabase'
          if (id.includes('react-router') || id.includes('lucide-react') || id.includes('zod')) {
            return 'vendor-ui'
          }
          return 'vendor-react'
        },
      },
    },
  },
  plugins: [devEntryMiddleware(), react(), tailwindcss()],
})
