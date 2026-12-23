import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { roomHead } from './room-head.mjs'
import { roomPageFor } from './src/data/roomPages.js'

// In development /livingroom and the rest are served from room.html; the
// build writes each one out in full (prerender.mjs)
const roomPagesDev = {
  name: 'room-pages-dev',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const page = roomPageFor(req.url.split('?')[0])
      if (!page) return next()
      const html = readFileSync('room.html', 'utf8').replace('<!--room-head-->', () => roomHead(page)).replace('<!--room-body-->', '')
      res.setHeader('Content-Type', 'text/html')
      res.end(await server.transformIndexHtml(req.url, html))
    })
  },
  // `npm run preview`: find dist/<slug>/index.html without a trailing slash,
  // as Vercel does
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      const page = roomPageFor(req.url.split('?')[0])
      if (page) req.url = `/${page.slug}/index.html`
      next()
    })
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), roomPagesDev],
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    copyPublicDir: !isSsrBuild,
    rollupOptions: isSsrBuild ? {} : { input: ['index.html', 'room.html'] }
  }
}))
