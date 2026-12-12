import { existsSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

// Vite copies public/ verbatim. Remove only replaced originals from the output.
export function imageOutput() {
  return {
    name: 'webp-public-assets',
    apply: 'build',
    writeBundle({ dir }) {
      for (const file of readdirSync(dir, { recursive: true })) {
        if (!/\.(png|jpe?g|gif)$/i.test(file) ||
            /(^|[\\/])(social|favicons)[\\/]|(^|[\\/])(apple-touch-icon|favicon|icon-)/i.test(file)) continue
        const original = join(dir, file)
        if (existsSync(original.replace(/\.[^.]+$/, '.webp'))) unlinkSync(original)
      }
    },
  }
}
