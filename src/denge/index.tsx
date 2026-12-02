import React from 'react'
import { createRoot } from 'react-dom/client'
import { DengeApp } from './DengeApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './denge.scss'
import './denge-quality.scss'

export function mountDenge(container:HTMLElement,initialPath='control'){
  const root=createRoot(container)
  root.render(<DengeApp initialPath={initialPath}/>)
  return ()=>root.unmount()
}
