import { imageOutput } from './scripts/image-output.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [imageOutput(),react(), { name: 'landing-entry', configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === '/landing-upgrade.js') req.url = '/src/landing/index.tsx'
      next()
    })
  } }],
  build: { rollupOptions: { output: { entryFileNames: chunk => chunk.name === 'landing' ? 'landing-upgrade.js' : 'assets/[name]-[hash].js' }, input: { landing: resolve(__dirname, 'src/landing/index.tsx'), main: resolve(__dirname, 'index.html'), ide: resolve(__dirname, 'ide.html') } } },
})
