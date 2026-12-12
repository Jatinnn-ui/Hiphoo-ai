import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

export async function prepareLandingImages() {
  const root = 'public/brand/mascot'
  async function convert(source, target, width) {
    const existing = await stat(target).catch(() => null)
    if (existing) return
    const image = sharp(source)
    if (width) image.resize({ width })
    await image.webp({ quality: 84, effort: 6 }).toFile(target)
  }
  for (const dir of [root, join(root, '256'), join(root, '512')]) {
    for (const name of await readdir(dir)) {
      if (/^hippo-.*\.png$/.test(name)) {
        await convert(
          join(dir, name),
          join(dir, name.replace(/\.png$/, '.webp')),
        )
      }
    }
  }
  for (const width of [256, 512]) {
    await convert(
      join(root, 'hippo-stairs.png'),
      join(root, String(width), 'hippo-stairs.webp'),
      width,
    )
  }
}
