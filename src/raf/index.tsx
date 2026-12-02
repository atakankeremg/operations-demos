import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { RafApp } from './RafApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './raf.css'

let root: Root | null = null

export function mountRaf(container: HTMLElement, initialPath = 'overview') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<RafApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
