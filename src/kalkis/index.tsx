import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { KalkisApp } from './KalkisApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './kalkis.css'

let root: Root | null = null

export function mountKalkis(container: HTMLElement, initialPath = 'turnaround') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<KalkisApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}
