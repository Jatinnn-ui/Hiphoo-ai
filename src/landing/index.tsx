import '../vitals'
function mount() {
  if (
    document.querySelector('x-dc') &&
    !document.querySelector('.site-nav[data-dc-tpl]')
  )
    return
  for (const node of document.querySelectorAll<HTMLElement>(
    '[data-island]:not([data-mounted])',
  )) {
    node.dataset.mounted = 'true'
    if (node.childElementCount && node.closest('#top')) continue
    const activate = () => {
      void import('./mount-section').then((module) =>
        module.renderSection(node),
      )
    }
    if (node.childElementCount && node.closest('.land') && !['Method', 'Hints', 'Languages'].includes(node.dataset.island || '')) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          observer.disconnect()
          activate()
        },
        { rootMargin: '900px' },
      )
      observer.observe(node)
    } else activate()
  }
  const header = document.querySelector<HTMLElement>('.site-nav')
  if (!header || header.dataset.ready) return
  header.dataset.ready = 'true'
  const menu = header.querySelector<HTMLButtonElement>('.menu-toggle')!
  menu.onclick = () =>
    menu.setAttribute(
      'aria-expanded',
      String(menu.getAttribute('aria-expanded') !== 'true'),
    )
  header
    .querySelector('nav')!
    .addEventListener('click', () =>
      menu.setAttribute('aria-expanded', 'false'),
    )
  header.addEventListener('keydown', event => { if (event.key === 'Escape') { menu.setAttribute('aria-expanded','false'); menu.focus() } })
  const update = () => {
    const y = window.scrollY
    header.style.setProperty(
      '--progress',
      String(
        y / Math.max(1, document.documentElement.scrollHeight - innerHeight),
      ),
    )
    const links = [
      ...header.querySelectorAll<HTMLAnchorElement>('nav a'),
    ].reverse()
    const current = links.find(
      (link) =>
        (document.querySelector(link.hash)?.getBoundingClientRect().top ??
          Infinity) <
        innerHeight * 0.5,
    )
    links.forEach((link) =>
      current === link
        ? link.setAttribute('aria-current', 'location')
        : link.removeAttribute('aria-current'),
    )
  }
  if (window.scrollY > 0) update()
  window.addEventListener('scroll', update, { passive: true })
  const reveal = new IntersectionObserver((entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('entered')
        reveal.unobserve(entry.target)
      }
    }),
  )
  document
    .querySelectorAll('main section')
    .forEach((section) => reveal.observe(section))
}
if (document.querySelector('x-dc')) {
  new MutationObserver(mount).observe(document.documentElement, {
    subtree: true,
    childList: true,
  })
} else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const startCanvas = async () => {
    const target = document.querySelector('#landing-space')
    if (!target) return
    const module = await import('./mount-section')
    module.renderCanvas(target)
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void startCanvas() }, {once:true})
  } else void startCanvas()

}
mount()

const startLanguagePicker = document.querySelector<HTMLElement>('.start-language-picker')
if (startLanguagePicker && !startLanguagePicker.dataset.ready) {
  startLanguagePicker.dataset.ready = 'true'
  const savedLanguage = localStorage.getItem('hiphoo-language')
  const options = [...startLanguagePicker.querySelectorAll<HTMLButtonElement>('[data-start-language]')]
  if (options.some((option) => option.dataset.startLanguage === savedLanguage)) {
    options.forEach((option) => {
      const selected = option.dataset.startLanguage === savedLanguage
      option.classList.toggle('selected', selected)
      option.setAttribute('aria-pressed', String(selected))
    })
  }
  startLanguagePicker.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-start-language]')
    if (!button) return
    options.forEach((option) => {
      const selected = option === button
      option.classList.toggle('selected', selected)
      option.setAttribute('aria-pressed', String(selected))
    })
    localStorage.setItem('hiphoo-language', button.dataset.startLanguage || 'python')
  })
}

if (document.documentElement.dataset.theme === 'dark') {
  document
    .querySelectorAll<HTMLImageElement>('[data-island] img[src$="-light.svg"]')
    .forEach((img) => {
      img.src = img.src.replace(/-light\.svg$/, '-dark.svg')
    })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, {once:true})
}
