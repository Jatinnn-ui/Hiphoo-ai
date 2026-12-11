import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'
const sections = import.meta.glob<{default: ComponentType}>('./sections/*.tsx', {eager:true})
function mount() {
  for (const node of document.querySelectorAll<HTMLElement>('[data-island]:not([data-mounted])')) {
    const Section = sections['./sections/'+node.dataset.island+'.tsx']?.default
    if (!Section || node.closest('template')) continue
    node.dataset.mounted = 'true'
    createRoot(node).render(<Section/>)
  }
  const header = document.querySelector<HTMLElement>('.site-nav')
  if (!header || header.dataset.ready) return
  header.dataset.ready = 'true'
  const menu = header.querySelector<HTMLButtonElement>('.menu-toggle')!
  menu.onclick = () => menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded') !== 'true'))
  header.querySelector('nav')!.addEventListener('click',()=>menu.setAttribute('aria-expanded','false'))
  const update = () => {
    const y = window.scrollY
    header.classList.toggle('compact',y>40)
    header.style.setProperty('--progress',String(y / Math.max(1,document.documentElement.scrollHeight-innerHeight)))
    const links = [...header.querySelectorAll<HTMLAnchorElement>('nav a')].reverse()
    const current = links.find(link=>(document.querySelector(link.hash)?.getBoundingClientRect().top ?? Infinity)<innerHeight*.5)
    links.forEach(link=>current===link?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'))
  }
  update()
  window.addEventListener('scroll',update,{passive:true})
  const reveal = new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('entered');reveal.unobserve(entry.target)}
  }))
  document.querySelectorAll('main section').forEach(section=>reveal.observe(section))
}
new MutationObserver(mount).observe(document.body,{subtree:true,childList:true})
mount()
