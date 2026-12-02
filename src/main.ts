import './fonts.css'
import './shell.css'

type Mount = (container: HTMLElement, initialPath?: string) => () => void

interface Demo {
  id: string
  name: string
  domain: string
  summary: string
  start: string
  load: () => Promise<Mount>
}

const demos: Demo[] = [
  { id: 'atlas', name: 'Kapsam', domain: 'Construction estimating & procurement', start: 'portfolio',
    summary: 'Project portfolio, estimate revisions, field progress and purchase decisions in one controlled chain.',
    load: async () => (await import('./kapsam/index.tsx')).mountKapsam },
  { id: 'mihenk', name: 'Mihenk', domain: 'Calibration & measurement assurance', start: 'queue',
    summary: 'Device registry, measurement results, tolerance decisions and verified certificates.',
    load: async () => (await import('./mihenk/index.tsx')).mountMihenk },
  { id: 'denge', name: 'Denge', domain: 'ERP integration control', start: 'control',
    summary: 'Finds system mismatches, assigns them, reconciles and safely reprocesses only the valid records.',
    load: async () => (await import('./denge/index.tsx')).mountDenge },
  { id: 'uptimeos', name: 'UptimeOS', domain: 'Equipment reliability & maintenance', start: 'overview',
    summary: 'Links a critical equipment signal to a failure report, work order, spare parts and close-out.',
    load: async () => (await import('./uptimeos/index.tsx')).mountUptimeOS },
  { id: 'vade', name: 'Vade', domain: 'Receivables & collections', start: 'overview',
    summary: 'Aging-based prioritisation, promise-to-pay tracking and disputed invoice handling.',
    load: async () => (await import('./vade/index.tsx')).mountVade },
  { id: 'raf', name: 'Raf', domain: 'Warehouse cycle counts & variances', start: 'overview',
    summary: 'Recounts out-of-tolerance items, separates pending movements and posts only real losses.',
    load: async () => (await import('./raf/index.tsx')).mountRaf },
  { id: 'marj', name: 'Marj', domain: 'Quote pricing & margin approval', start: 'overview',
    summary: 'Calculates quote margins, flags lines below floor price and routes approval to the right level.',
    load: async () => (await import('./marj/index.tsx')).mountMarj },
  { id: 'yelkovan', name: 'Yelkovan', domain: 'Wind farm asset control', start: 'overview',
    summary: 'Traces a production drop to a single turbine, logs the loss, plans maintenance and recommissions it.',
    load: async () => (await import('./yelkovan/index.tsx')).mountYelkovan },
  { id: 'debi', name: 'Debi', domain: 'Water network loss control', start: 'network',
    summary: 'Narrows non-revenue water down to a pipeline, isolates it, dispatches a crew and closes the repair.',
    load: async () => (await import('./debi/index.tsx')).mountDebi },
  { id: 'kalkis', name: 'Kalkış', domain: 'Aircraft turnaround control', start: 'turnaround',
    summary: 'Flight and turnaround records, service tasks and coded delays with a live departure estimate.',
    load: async () => (await import('./kalkis/index.tsx')).mountKalkis }
]

const landing = document.getElementById('landing') as HTMLElement
const shell = document.getElementById('demo-shell') as HTMLElement
const content = document.getElementById('demo-content') as HTMLElement

let activeId: string | null = null
let cleanup: (() => void) | null = null

function renderLanding() {
  landing.innerHTML = `
    <header class="landing-head">
      <h1>Operations Demos</h1>
      <p>Ten interactive operations applications built with React 19 and TypeScript.
         Every record, company and person in them is fictional. Each demo runs entirely in the browser
         and keeps its state in local storage; use the reset action inside a demo to restore the sample data.</p>
    </header>
    <ol class="demo-grid">
      ${demos.map((demo, index) => `
        <li>
          <a href="#/demo/${demo.id}/${demo.start}">
            <span class="demo-index">${String(index + 1).padStart(2, '0')}</span>
            <strong>${demo.name}</strong>
            <em>${demo.domain}</em>
            <span class="demo-summary">${demo.summary}</span>
          </a>
        </li>`).join('')}
    </ol>`
}

function parseRoute() {
  const match = location.hash.match(/^#\/demo\/([^/]+)(?:\/(.*))?$/)
  return match ? { id: match[1], path: match[2] ?? '' } : null
}

async function route() {
  const target = parseRoute()
  const demo = target ? demos.find(item => item.id === target.id) : undefined

  if (!demo) {
    cleanup?.()
    cleanup = null
    activeId = null
    content.innerHTML = ''
    shell.hidden = true
    document.body.classList.remove('demo-route')
    landing.hidden = false
    document.title = 'Operations Demos'
    return
  }

  // Demos update the hash themselves while navigating; only a different demo triggers a remount.
  if (demo.id === activeId) return
  cleanup?.()
  activeId = demo.id
  landing.hidden = true
  shell.hidden = false
  document.body.classList.add('demo-route')
  document.title = `${demo.name} · Operations Demos`
  const mount = await demo.load()
  if (activeId !== demo.id) return
  cleanup = mount(content, target?.path || demo.start)
}

renderLanding()
window.addEventListener('hashchange', () => { void route() })
void route()
