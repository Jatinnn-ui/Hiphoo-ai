// Controls shared by the two supplied design exports. Their layout remains intact.
document.addEventListener('DOMContentLoaded', () => {
  const requested = new URLSearchParams(location.search).get('theme')
  const theme = requested === 'dark' || requested === 'light'
    ? requested
    : localStorage.getItem('hiphoo-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  document.documentElement.dataset.theme = theme
  const script = document.querySelector('script[data-dc-script]')
  if (script) {
    const props = JSON.parse(script.getAttribute('data-props'))
    props.theme.default = theme
    script.setAttribute('data-props', JSON.stringify(props))
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-toggle]')
    if (!button) return
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('hiphoo-theme', next)
    const url = new URL(location.href)
    url.searchParams.set('theme', next)
    location.href = url.href
  })
})
