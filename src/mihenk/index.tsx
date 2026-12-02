import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MihenkApp } from './MihenkApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './mihenk.scss'

let root: Root | null = null

export function mountMihenk(container:HTMLElement, initialPath='queue') {
  root?.unmount()
  container.innerHTML=''
  root=createRoot(container)
  root.render(<MihenkApp initialPath={initialPath}/>)
  return () => { root?.unmount(); root=null }
}
