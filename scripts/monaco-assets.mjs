import { readdirSync, readFileSync } from 'node:fs'
import { resolve, relative } from 'node:path'

// Keep the existing AMD loading behavior and lazy language services on our origin.
export function monacoAssets() {
  const root = resolve('node_modules/monaco-editor')
  const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  const prefix = '/assets/monaco-' + version
  return {
    name: 'self-hosted-monaco',
    config() {
      return { define: { 'import.meta.env.MONACO_VS_PATH': JSON.stringify(prefix + '/vs') } }
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith(prefix + '/')) {
          req.url = '/@fs/' + resolve(root, 'min').replaceAll('\\', '/') + req.url.slice(prefix.length)
        }
        next()
      })
    },
    generateBundle() {
      const emitDirectory = (directory) => {
        for (const file of readdirSync(directory, { withFileTypes: true })) {
          const path = resolve(directory, file.name)
          if (file.isDirectory()) emitDirectory(path)
          else this.emitFile({
            type: 'asset',
            fileName: prefix.slice(1) + '/' + relative(resolve(root, 'min'), path).replaceAll('\\', '/'),
            source: readFileSync(path),
          })
        }
      }
      emitDirectory(resolve(root, 'min'))
      this.emitFile({ type: 'asset', fileName: prefix.slice(1) + '/LICENSE', source: readFileSync(resolve(root, 'LICENSE')) })
    },
  }
}
