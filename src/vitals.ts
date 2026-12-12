import type { Metric } from 'web-vitals'

// Collection is enabled only for deployments that configure a same-origin collector.
const endpoint = import.meta.env.VITE_VITALS_PATH as string | undefined
if (endpoint && /^\/[a-zA-Z0-9/_-]+$/.test(endpoint)) {
  const route = location.pathname === '/ide.html' ? 'ide'
    : location.pathname === '/login.html' ? 'login' : 'landing'
  const report = ({ name, value, rating }: Metric) => {
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, value, rating, route, device: innerWidth < 768 ? 'mobile' : 'desktop' }),
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).catch(() => {})
  }
  const start = () => {
    void import('web-vitals').then(({ onCLS, onINP, onLCP, onFCP, onTTFB }) => {
      onCLS(report)
      onINP(report)
      onLCP(report)
      onFCP(report)
      onTTFB(report)
    }).catch(() => {})
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
