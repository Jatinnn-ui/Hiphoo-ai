import { readFileSync, writeFileSync } from 'node:fs'
import { prepareLandingImages } from './landing-images.mjs'
import { sectionMarkup } from './landing-sections.mjs'
import { resolve } from 'node:path'

// The authoring export remains editable. Serve its static markup without
// loading the design editor's compiler and second copy of React.
const route = '/design/landing/Landing.dc.html'
const tokens = {
  bg: 'bg',
  panel: 'surface',
  panel2: 'surface-2',
  text: 'text',
  muted: 'landing-muted',
  brand: 'brand',
  onBrand: 'on-brand',
  line: 'line',
  code: 'surface',
  k: 'brand',
  f: 'brand',
  n: 'landing-muted',
  s: 'text',
  c: 'landing-muted',
  danger: 'text',
  errBg: 'surface-2',
  cta: 'amethyst-800',
  ctaText: 'amethyst-50',
  ctaBtn: 'amethyst-50',
  ctaBtnText: 'amethyst-900',
}
function render(prerender = true) {
  const source = readFileSync(resolve('public' + route), 'utf8')
  const css = source.match(/<helmet>([\s\S]+?)<\/helmet>/)[1]
  const sections = prerender ? sectionMarkup() : {}
  return source
    .replace(/<script src="\.\/(?:vendor\/[^"]+|support\.js)"[^\n]+\n/g, '')
    .replace('<script defer src="./space.js"></script>', '')
    .replace(/<helmet>[\s\S]+?<\/helmet>/, '')
    .replace('</head>', css + '</head>')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (tag, href) => {
      if (!prerender) return tag
      const url = new URL(href, 'http://localhost' + route)
      const contents = readFileSync(
        resolve('public' + url.pathname),
        'utf8',
      ).replace(
        /url\(['"]?([^)'"]+)['"]?\)/g,
        (_, path) => 'url(' + new URL(path, url).pathname + ')',
      )
      return '<style>' + contents + '</style>'
    })
    .replace(/(<section[^>]*class="land"[^>]*><div[^>]*data-island="(\w+)"[^>]*>)[\s\S]*?<\/section>/g,
      (_, opening, name) => opening + (sections[name] || '') + '</div></section>')
    .replace(/data-island="(HeroBadges|HeroSteps)"><\/div>/g,
      (_, name) => 'data-island="' + name + '">' + (sections[name] || '') + '</div>')
    .replace('<x-dc>', '')
    .replace('</x-dc>', '')
    .replace(/<script type="text\/x-dc"[\s\S]+?<\/script>/, '')
    .replace(/\{\{t\.(\w+)\}\}/g, (_, key) => {
      if (!(key in tokens)) throw new Error('Missing landing token ' + key)
      return 'var(--' + tokens[key] + ')'
    })
}
export function landingHtml() {
  return {
    name: 'static-landing-export',
    buildStart: prepareLandingImages,
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!['/', '/index.html', route].includes(req.url?.split('?')[0])) return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(render(true))
      })
    },
    writeBundle(options) {
      const html = render(true)
      writeFileSync(resolve(options.dir || 'dist', '.' + route), html)
      writeFileSync(resolve(options.dir || 'dist', 'index.html'), html)
    },
  }
}
