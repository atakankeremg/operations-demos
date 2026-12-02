import React from 'react'
import { createRoot } from 'react-dom/client'
import { UptimeOSApp } from './UptimeOSApp'
import '../demo-kit/motion.css'
import '../demo-kit/ui.css'
import './uptimeos.scss'

export function mountUptimeOS(container:HTMLElement,initialPath='overview'){
  const root=createRoot(container)
  root.render(<UptimeOSApp initialPath={initialPath}/>)
  return()=>root.unmount()
}
