import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { VadeApp } from './VadeApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './vade.css'

let root: Root | null = null

export function mountVade(container: HTMLElement, initialPath = 'overview') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<VadeApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
