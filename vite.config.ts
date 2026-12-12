import { monacoAssets } from './scripts/monaco-assets.mjs'
import { imageOutput } from './scripts/image-output.mjs'
import { defineConfig, loadEnv } from 'vite'
import { landingHtml } from './scripts/landing-html.mjs'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig(({ mode, command }) => {
  const environment = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = environment.VITE_API_URL
  if (environment.VITE_VITALS_PATH && !/^\/[a-zA-Z0-9/_-]+$/.test(environment.VITE_VITALS_PATH)) {
    throw new Error('VITE_VITALS_PATH must be a same-origin path without query parameters')
  }
  if (command === 'build' && apiUrl && /https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(apiUrl)) {
    throw new Error('VITE_API_URL points to localhost in a production build')
  }
  return {
  server: {
    watch: { ignored: ['**/.venv/**', '**/output/**'] },
  },
  plugins: [monacoAssets(), imageOutput(),
    landingHtml(),
    react(),
    {
      name: 'landing-entry',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/landing-upgrade.js') {
            _res.setHeader('Content-Type', 'text/javascript')
            _res.end(
              "import RefreshRuntime from '/@react-refresh'; RefreshRuntime.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => t => t; window.__vite_plugin_react_preamble_installed__ = true; await import('/src/landing/index.tsx')",
            )
            return
          }
          next()
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'landing'
            ? 'landing-upgrade.js'
            : 'assets/[name]-[hash].js',
      },
      input: {
        landing: resolve(__dirname, 'src/landing/index.tsx'),
        main: resolve(__dirname, 'index.html'),
        ide: resolve(__dirname, 'ide.html'),
        login: resolve(__dirname, 'login.html'),
      },
    },
  },
  }
})
