import React from 'react'
import { stagger } from '../demo-kit/motion'
import { copy } from './copy'
import { crewOf } from './metrics'
import type { FlightSchedule, ScheduleRow } from './metrics'
import type { KalkisState, Locale } from './types'

interface TimelineProps {
  locale: Locale
  state: KalkisState
  schedule: FlightSchedule
  frozen: boolean
  onBar: (taskId: string) => void
  onStart: (taskId: string) => void
  onComplete: (taskId: string) => void
  onEdit: (taskId: string) => void
  onDelete: (taskId: string) => void
}

const Icon = ({ d, size = 14 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const PATH = {
  pencil: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z M13 7l3 3',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  plus: 'M12 5v14M5 12h14',
  play: 'M7 5v14l11-7z',
  check: 'm5 12 4 4L19 6'
}

/**
 * Hizmet zaman çizelgesi. Dikey hatlar her şeridin kendi içinde çizilir
 * (CSS değişkeni ile): sütun genişlikleri değişse de yüzde konumu doğru kalır.
 */
export function Timeline({ locale, state, schedule, frozen, onBar, onStart, onComplete, onEdit, onDelete }: TimelineProps) {
  const c = copy[locale]
  const { flight, elapsed, span } = schedule
  const pct = (minute: number) => `${(Math.min(1, Math.max(0, minute) / span) * 100).toFixed(2)}%`
  const step = span > 90 ? 20 : 10
  const ticks = Array.from({ length: Math.floor(span / step) + 1 }, (_, index) => index * step)
  const rows = [...schedule.rows].sort((a, b) => a.plannedStart - b.plannedStart || a.task.offset - b.task.offset)

  const depsLabel = (row: ScheduleRow) => {
    const names = row.task.dependsOn.map(id => flight.tasks.find(task => task.id === id)?.label[locale]).filter(Boolean)
    return names.length ? `${c.waitsFor}: ${names.join(', ')}` : c.independent
  }

  return (
    <div className="kl-timeline" style={{ ['--now' as string]: pct(elapsed), ['--plan' as string]: pct(flight.plannedGround) } as React.CSSProperties}>
      <div className="kl-axis" aria-hidden="true">
        {ticks.map((minute, index) => (
          <span key={minute} style={{ left: pct(minute) }}>{index === ticks.length - 1 ? `${minute} ${c.min}` : minute}</span>
        ))}
        <i className="kl-axis-plan" style={{ left: pct(flight.plannedGround) }}>{c.std} · {flight.plannedGround} {c.min}</i>
        <i className="kl-axis-now" style={{ left: pct(elapsed) }}>{c.now}</i>
      </div>

      {rows.map((row, index) => {
        const crew = crewOf(state, row.task.crewId)
        const canStart = !frozen && row.state === 'waiting'
        const canComplete = !frozen && (row.state === 'active' || row.state === 'late')
        const label = row.task.label[locale]
        return (
          <div key={row.task.id} className={`kl-row dk-row is-${row.state}`} style={stagger(index)}>
            <div className="kl-row-head">
              <b>{label}</b>
              <small>{crew?.name[locale]} · <span title={depsLabel(row)}>{row.task.dependsOn.length ? `${c.waitsFor} ${row.task.dependsOn.length}` : c.independent}</span></small>
            </div>
            <div className="kl-lane">
              {row.inherited > 0 && (
                <i className="kl-shadow" style={{ left: pct(row.plannedStart), width: `${((row.plannedEnd - row.plannedStart) / span) * 100}%` }} aria-hidden="true" />
              )}
              <button
                type="button"
                className={`kl-bar is-${row.state}${row.manual ? ' is-manual' : ''}`}
                style={{ left: pct(row.start), width: `${(((row.end - row.start) / span) * 100).toFixed(2)}%` }}
                onClick={() => !frozen && onBar(row.task.id)}
                title={`${label}: ${row.start}–${row.end} ${c.min}`}
                aria-label={`${label}: ${c.delayFor}`}
                disabled={frozen}
              >
                <span className="kl-bar-label">{row.task.duration} {c.min}</span>
                {row.own > 0 && <em className="kl-bar-delay">+{row.own}</em>}
                {row.own < 0 && <em className="kl-bar-early">{row.own}</em>}
              </button>
            </div>
            <div className="kl-row-tail">
              <span className={`kl-state is-${row.state}`}>{c[row.state]}</span>
              <div className="kl-row-actions">
                {canStart && <button type="button" className="kl-mini primary" onClick={() => onStart(row.task.id)}><Icon d={PATH.play} size={12} />{c.start}</button>}
                {canComplete && <button type="button" className="kl-mini primary" onClick={() => onComplete(row.task.id)}><Icon d={PATH.check} size={12} />{c.complete}</button>}
                {!canStart && !canComplete && <span className="kl-mini-gap" aria-hidden="true" />}
                <button type="button" className="kl-icon" onClick={() => onBar(row.task.id)} aria-label={`${label}: ${c.delayFor}`} title={c.delayFor} disabled={frozen}><Icon d={PATH.plus} /></button>
                <button type="button" className="kl-icon" onClick={() => onEdit(row.task.id)} aria-label={`${label}: ${c.editTask}`} title={c.editTask} disabled={frozen}><Icon d={PATH.pencil} /></button>
                <button type="button" className="kl-icon danger" onClick={() => onDelete(row.task.id)} aria-label={`${label}: ${c.deleteTask}`} title={c.deleteTask} disabled={frozen || flight.tasks.length <= 1}><Icon d={PATH.trash} /></button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
