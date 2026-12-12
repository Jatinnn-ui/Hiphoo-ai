import { buildSync } from 'esbuild'
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'

export function sectionMarkup() {
  const directory = 'src/landing/sections'
  const entries = readdirSync(directory).filter((file) => file.endsWith('.tsx'))
  const source = entries
    .map((file) => {
      const name = file.slice(0, -4)
      return (
        'export { default as ' +
        name +
        " } from './" +
        directory +
        '/' +
        file +
        "'"
      )
    })
    .join('\n')
  const result = buildSync({
    stdin: { contents: source, resolveDir: resolve('.') },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    packages: 'external',
    write: false,
  })
  const compiled = { exports: {} }
  Function(
    'exports',
    'module',
    'require',
    result.outputFiles[0].text,
  )(compiled.exports, compiled, createRequire(import.meta.url))
  return Object.fromEntries(
    Object.entries(compiled.exports).map(([name, Component]) => [
      name,
      renderToStaticMarkup(createElement(Component)),
    ]),
  )
}
