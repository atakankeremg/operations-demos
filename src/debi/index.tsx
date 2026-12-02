import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { DebiApp } from './DebiApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './debi.css'

let root: Root | null = null

export function mountDebi(container: HTMLElement, initialPath = 'network') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<DebiApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
