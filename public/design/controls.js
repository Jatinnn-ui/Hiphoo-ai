// Controls shared by the two supplied design exports. Their layout remains intact.
(() => {
  const requested = new URLSearchParams(location.search).get('theme')
  let savedTheme
  try { savedTheme = localStorage.getItem('hiphoo-theme') } catch {}
  const theme = requested === 'dark' || requested === 'light'
    ? requested
    : (savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  document.documentElement.dataset.theme = theme
  document.addEventListener('DOMContentLoaded', () => {
    const script = document.querySelector('script[data-dc-script]')
    if (script) {
      const props = JSON.parse(script.getAttribute('data-props'))
      props.theme.default = theme
      script.setAttribute('data-props', JSON.stringify(props))
    }
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-theme-toggle]')
      if (!button) return
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem('hiphoo-theme', next) } catch {}
      const url = new URL(location.href)
      url.searchParams.set('theme', next)
      if (document.querySelector('x-dc')) {
        location.href = url.href
        return
      }
      document.documentElement.dataset.theme = next
      document.querySelectorAll('img[src$="-light.svg"], img[src$="-dark.svg"]').forEach((image) => {
        image.src = image.src.replace(/-(light|dark)\.svg$/, '-' + next + '.svg')
      })
      history.replaceState(history.state, '', url.href)
    })
  })
})()
