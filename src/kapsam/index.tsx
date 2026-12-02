import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { KapsamApp } from './KapsamApp'
import '../demo-kit/ui.css'
import './kapsam.css'

let root: Root | null = null

export function mountKapsam(container: HTMLElement, initialPath = 'portfolio') {
  root?.unmount()
  container.innerHTML = ''
  root = createRoot(container)
  root.render(<KapsamApp initialPath={initialPath} />)
  return () => {
    root?.unmount()
    root = null
  }
}

