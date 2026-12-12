import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'
import { DeepSpaceLuxuryCanvas } from '../components/DeepSpaceLuxuryCanvas'
const sections = import.meta.glob<{ default: ComponentType }>(
  './sections/*.tsx',
  { eager: true },
)
export function renderSection(node: HTMLElement) {
  const Section =
    sections['./sections/' + node.dataset.island + '.tsx']?.default
  if (!Section) return
  createRoot(node).render(<Section />)
}
export function renderCanvas(node: Element) {
  createRoot(node).render(<DeepSpaceLuxuryCanvas theme="auto" />)
}

