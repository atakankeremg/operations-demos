import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { YelkovanApp } from './YelkovanApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './yelkovan.css'

let root: Root | null = null

export function mountYelkovan(container: HTMLElement, initialPath = 'overview') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<YelkovanApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
