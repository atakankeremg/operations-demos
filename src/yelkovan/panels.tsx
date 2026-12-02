import React from 'react'
import { powerAt } from './metrics'
import type { EventKind, TurbineStatus, WorkOrderStatus } from './types'

/* ------------------------------------------------------------------ simgeler */

const icons = {
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12 4 4L19 6" />,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  wrench: <path d="M14.7 6.3a4 4 0 0 0 5 5L13 18a2.1 2.1 0 0 1-3-3l6.7-6.7Z M3 21l5-5" />,
  gauge: <><path d="M4 15a8 8 0 1 1 16 0" /><path d="m12 15 4-5" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  note: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h6M9 16h6" /></>,
  sliders: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  alert: <><path d="M12 3 2.7 20h18.6z" /><path d="M12 9v5M12 18h.01" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" /></>,
  edit: <path d="M4 20h4l11-11-4-4L4 16zM13 7l4 4" />,
  play: <path d="M7 5v14l12-7z" />
} as const

export const Icon = ({ name, size = 16 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

/* ------------------------------------------------------------------- rotor */

export function Rotor({ spinning, rpm = 0 }: { spinning: boolean; rpm?: number }) {
  // Dönüş süresi gerçek devirden türetilir; 12 rpm türbin 5 saniyede bir tur.
  const duration = rpm > 0 ? Math.max(1.6, 60 / rpm) : 0
  return (
    <svg viewBox="0 0 48 56" className="yk-rotor" aria-hidden="true">
      <path d="M23 24 L23 54" className="yk-mast" />
      <g className={spinning ? 'yk-blades is-spinning' : 'yk-blades'} style={spinning ? { animationDuration: `${duration}s` } : undefined}>
        <path d="M23 22 L23 3" className="yk-blade" />
        <path d="M23 22 L39 32" className="yk-blade" />
        <path d="M23 22 L7 32" className="yk-blade" />
      </g>
      <circle cx="23" cy="22" r="2.6" className="yk-hub" />
    </svg>
  )
}

/* -------------------------------------------------------------------- piller */

export const StatusPill = ({ status, label }: { status: TurbineStatus; label: string }) => (
  <span className={`yk-pill ${status}`}><i aria-hidden="true" />{label}</span>
)

export const KindPill = ({ kind, label }: { kind: EventKind; label: string }) => (
  <span className={`yk-kind ${kind}`}>{label}</span>
)

export const OrderPill = ({ status, label }: { status: WorkOrderStatus; label: string }) => (
  <span className={`yk-order-pill ${status}`}>{label}</span>
)

/* ----------------------------------------------------------------- grafikler */

export function OutputChart({ series, limit, limitLabel, nowLabel, nowValue }: { series: number[]; limit: number; limitLabel: string; nowLabel: string; nowValue: number }) {
  const max = Math.max(...series, limit, nowValue) * 1.08
  const points = series.map((value, index) => `${(index / (series.length - 1)) * 100},${100 - (value / max) * 100}`).join(' ')
  const area = `0,100 ${points} 100,100`
  const limitY = 100 - (limit / max) * 100
  const nowY = 100 - (nowValue / max) * 100
  return (
    <div className="yk-chart">
      <div className="yk-chart-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={area} className="yk-chart-area" />
          <polyline points={points} className="yk-chart-line" />
          <line x1="0" x2="100" y1={limitY} y2={limitY} className="yk-chart-limit" />
        </svg>
        <span className="yk-chart-tag is-limit" style={{ top: `${limitY}%` }}>{limitLabel}</span>
        {/* Anlık güç: serinin ucunda canlı nokta; grafik KPI ile aynı değeri gösterir */}
        <i className="yk-chart-dot is-live" style={{ left: '100%', top: `${nowY}%` }} aria-hidden="true" />
        <span className="yk-chart-tag is-now" style={{ top: `${nowY}%` }}>{nowLabel}</span>
      </div>
      <ul className="yk-chart-axis">
        {[0, 6, 12, 18, 23].map(hour => <li key={hour} style={{ left: `${(hour / 23) * 100}%` }}>{String(hour).padStart(2, '0')}:00</li>)}
      </ul>
    </div>
  )
}

export function PowerCurve({ wind, rated, power, ratedLabel, capLabel, cap }: { wind: number; rated: number; power: number; ratedLabel: string; capLabel?: string; cap?: number }) {
  const steps = Array.from({ length: 27 }, (_, index) => index)
  const points = steps.map(speed => `${(speed / 26) * 100},${100 - (powerAt(speed, rated) / rated) * 100}`).join(' ')
  const x = (Math.min(wind, 26) / 26) * 100
  const y = 100 - (power / rated) * 100
  const capY = cap !== undefined ? 100 - cap : undefined
  return (
    <div className="yk-chart yk-chart-curve">
      <div className="yk-chart-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2="100" y1="0" y2="0" className="yk-chart-limit" />
          <polyline points={points} className="yk-chart-line" />
          {capY !== undefined && <line x1="0" x2="100" y1={capY} y2={capY} className="yk-chart-cap" />}
          <line x1={x} x2={x} y1="0" y2="100" className="yk-chart-cursor" />
        </svg>
        {/* Nokta SVG dışında: ölçeksiz çizimde daire yassılaşmasın */}
        <i className="yk-chart-dot" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
        <span className="yk-chart-tag is-rated">{ratedLabel}</span>
        {capY !== undefined && capLabel && <span className="yk-chart-tag is-cap" style={{ top: `${capY}%` }}>{capLabel}</span>}
      </div>
      <ul className="yk-chart-axis">
        {[0, 6, 12, 18, 25].map(speed => <li key={speed} style={{ left: `${(speed / 26) * 100}%` }}>{speed} m/s</li>)}
      </ul>
    </div>
  )
}
