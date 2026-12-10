import React from 'react'
import { createRoot } from 'react-dom/client'
import { DeepSpaceLuxuryCanvas } from './components/DeepSpaceLuxuryCanvas'

const mounted = new WeakSet<Element>()
function mountSpace() {
  const mount = document.getElementById('landing-space')
  if (!mount || mounted.has(mount)) return
  mounted.add(mount)
  createRoot(mount).render(<DeepSpaceLuxuryCanvas theme="auto" />)
}

mountSpace()
const observer = new MutationObserver(mountSpace)
observer.observe(document.documentElement, { childList: true, subtree: true })
