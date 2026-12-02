import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MarjApp } from './MarjApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './marj.css'

let root: Root | null = null

export function mountMarj(container: HTMLElement, initialPath = 'overview') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<MarjApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
