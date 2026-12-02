import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePref } from '../demo-kit/prefs'
import { stagger } from '../demo-kit/motion'
import { Empty, Select } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { bi, copy, fmt } from './copy'
import { reasonLabels, reasonOrder, serviceLabels, serviceOrder, tasksFromTemplate } from './data'
import { loadKalkisState, resetKalkisState, saveKalkisState } from './store'
import {
  addMinutes, apronSummary, crewOf, flightOf, impactOf, minutesBetween, occupancy, scheduleOf, simNow, standOf, taskOf, toLocalISO
} from './metrics'
import type { FlightSchedule } from './metrics'
import { DelayModal, FlightModal, TaskModal, fmtClock } from './modals'
import type { DelayForm, FlightForm, TaskForm } from './modals'
import { Timeline } from './Timeline'
import type { Actor, AuditEntry, Bilingual, Flight, KalkisState, Locale, Risk } from './types'

const NAV = ['turnaround', 'stands', 'delays', 'audit'] as const
type View = (typeof NAV)[number]

type ModalState =
  | { type: 'flight'; flightId?: string; standId?: string }
  | { type: 'task'; flightId: string; taskId?: string }
  | { type: 'delay'; flightId: string; taskId?: string; delayId?: string }

const icons = {
  turnaround: <><path d="M3 12h18" /><path d="M7 7h10M5 17h14" /><circle cx="15" cy="12" r="2" /></>,
  stands: <><rect x="3" y="4" width="7" height="7" rx="1.5" /><rect x="14" y="4" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  delays: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  audit: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h6M9 16h4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  pencil: <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z M13 7l3 3" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  plane: <path d="M10.2 2.7a1.8 1.8 0 0 1 3.6 0v6l7.6 4.4v2.6l-7.6-2.3v4.4l2.4 1.8v1.9L12 20.7l-4.2 1-.1-1.9 2.5-1.8v-4.4L2.6 15.7v-2.6l7.6-4.4Z" />
} as const

const Icon = ({ name, size = 16 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'plane' ? 'currentColor' : 'none'} stroke={name === 'plane' ? 'none' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

/* Bileşen dışında tanımlı: içeride tanımlansaydı her saat tikinde yeniden
   kurulur, giriş animasyonu dört saniyede bir tekrar oynardı */
const Kpi = ({ index, title, value, unit, foot, tone = '', meter }: { index: number; title: string; value: React.ReactNode; unit?: string; foot?: React.ReactNode; tone?: string; meter?: number }) => (
  <article className={`kl-kpi dk-rise ${tone}`} style={stagger(index)}>
    <span>{title}</span>
    <b className="dk-num">{value}{unit && <em>{unit}</em>}</b>
    {meter !== undefined ? <i className="kl-meter"><u style={{ width: `${Math.min(100, meter * 100)}%` }} /></i> : <small>{foot}</small>}
  </article>
)

const RiskChip = ({ locale, risk, status }: { locale: Locale; risk: Risk; status?: Flight['status'] }) => {
  const c = copy[locale]
  return (
    <span className={`kl-chip is-${status === 'departed' ? 'departed' : status === 'cancelled' ? 'cancelled' : risk}`}>
      {status === 'departed' ? c.departed : status === 'cancelled' ? c.cancelled : c[risk]}
    </span>
  )
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value))
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const RISK_RANK: Record<Risk, number> = { delayed: 2, atRisk: 1, onTime: 0 }

export function KalkisApp({ initialPath = 'turnaround' }: { initialPath?: string }) {
  const [locale, setLocale] = usePref<Locale>('kalkis.locale', 'TR')
  const [standSort, setStandSort] = usePref<'departure' | 'risk'>('kalkis.standSort', 'departure')
  const [state, setState] = useState<KalkisState>(() => loadKalkisState())
  const [path, setPath] = useState(initialPath || 'turnaround')
  const [tick, setTick] = useState(0)
  const [notice, setNotice] = useState<{ text: string; undo?: KalkisState } | null>(null)
  const [modal, setModal] = useState<ModalState | null>(null)
  const [query, setQuery] = useState('')
  const [reasonFilter, setReasonFilter] = useState('all')
  const [flightFilter, setFlightFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [auditQuery, setAuditQuery] = useState('')
  const [actorFilter, setActorFilter] = useState('all')

  const c = copy[locale]
  const tag = locale === 'TR' ? 'tr-TR' : 'en-GB'
  const t = (value: Bilingual) => value[locale]
  const route = path.split('/').filter(Boolean)
  const view = (NAV.includes(route[0] as View) ? route[0] : 'turnaround') as View

  /* "Şimdi" çizgisi ilerlesin: gösterim için 4 saniyede bir dakika */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setTick(value => value + 1), 4000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const nowMs = simNow(state, tick)
  const clock = (ms: number) => fmtClock(ms, locale)
  const signed = (minutes: number) => `${minutes > 0 ? '+' : minutes < 0 ? '−' : '±'}${Math.abs(minutes)} ${c.min}`
  const when = (iso: string) => {
    const ms = new Date(iso).getTime()
    if (Number.isNaN(ms)) return iso
    const sameDay = iso.slice(0, 10) === state.day || iso.slice(0, 10) === toLocalISO(Date.now()).slice(0, 10)
    return sameDay ? clock(ms) : new Intl.DateTimeFormat(tag, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms))
  }
  const riskLabel = (risk: Risk) => c[risk]
  const actorLabel = (actor: Actor) => c[actor]

  const go = (next: string) => {
    setPath(next)
    history.replaceState({ demo: 'kalkis' }, '', `#/demo/kalkis/${next}`)
    // Kaydırma kabuğun yüzeyinde: en yakın kaydırılabilir ata ne olursa olsun başa dön
    requestAnimationFrame(() => document.querySelector('.kl-app')?.scrollIntoView({ block: 'start' }))
  }

  /* ------------------------------------------------------------- türetmeler */

  const schedules = useMemo(() => {
    const map = new Map<string, FlightSchedule>()
    for (const flight of state.flights) map.set(flight.id, scheduleOf(flight, state.delays, nowMs))
    return map
  }, [state.flights, state.delays, nowMs])
  const summary = useMemo(() => apronSummary(state, nowMs), [state, nowMs])
  const activeFlights = state.flights.filter(flight => flight.status === 'turnaround')
  const occupied = occupancy(state)

  const routedFlight = route[0] === 'turnaround' ? flightOf(state, route[1]) : undefined
  const current = routedFlight ?? flightOf(state, state.activeFlightId) ?? activeFlights[0]
  const currentSchedule = current ? schedules.get(current.id) : undefined

  /* --------------------------------------------------------------- kayıt */

  const commit = (next: KalkisState, message?: string, undoable = false) => {
    const previous = undoable ? state : undefined
    next.clockOffset = state.clockOffset + tick
    next.lastUpdated = new Date().toISOString()
    setTick(0)
    setState(next)
    saveKalkisState(next)
    if (message) setNotice({ text: message, undo: previous })
  }

  const undo = () => {
    if (!notice?.undo) return
    const previous: KalkisState = { ...notice.undo, clockOffset: state.clockOffset + tick }
    setTick(0)
    setState(previous)
    saveKalkisState(previous)
    setNotice({ text: c.undone })
  }

  const log = (next: KalkisState, actor: Actor, title: Bilingual, detail: Bilingual, flightId?: string) => {
    const entry: AuditEntry = { id: uid('au'), at: new Date().toISOString(), actor, title, detail, flightId }
    next.audit.unshift(entry)
  }

  /* ------------------------------------------------------------- uçuşlar */

  const saveFlight = (form: FlightForm, flightId?: string) => {
    const next = clone(state)
    if (flightId) {
      const flight = flightOf(next, flightId)!
      const typeChanged = flight.aircraft !== form.aircraft
      Object.assign(flight, form)
      if (typeChanged && flight.tasks.every(task => task.status === 'planned')) {
        // Tip değişti, hiçbir görev başlamadı: hizmet planı şablondan yeniden kurulur
        flight.tasks = tasksFromTemplate(flight.id, form.aircraft)
        next.delays = next.delays.filter(item => item.flightId !== flight.id)
      }
      const stdText = clock(addMinutes(new Date(form.onBlocks).getTime(), form.plannedGround))
      const detail = `${form.flightNo} · ${form.aircraft} · ${standOf(next, form.standId)?.code} · STD ${stdText}`
      log(next, 'supervisor', bi('auFlightUpdated'), { TR: detail, EN: detail }, flight.id)
      commit(next, fmt(c.msgFlightUpdated, { no: form.flightNo }), true)
    } else {
      const id = uid('fl')
      const flight: Flight = { id, ...form, status: 'turnaround', tasks: tasksFromTemplate(id, form.aircraft) }
      next.flights.push(flight)
      next.activeFlightId = id
      const stdText = clock(addMinutes(new Date(form.onBlocks).getTime(), form.plannedGround))
      const detail = `${form.flightNo} · ${form.aircraft} · ${standOf(next, form.standId)?.code} · STD ${stdText}`
      log(next, 'supervisor', bi('auFlightAdded'), { TR: detail, EN: detail }, id)
      commit(next, fmt(c.msgFlightAdded, { no: form.flightNo, t: stdText }), true)
      go(`turnaround/${id}`)
    }
    setModal(null)
  }

  const cancelFlight = (flightId: string) => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    flight.status = 'cancelled'
    const fallback = next.flights.find(item => item.status === 'turnaround')
    next.activeFlightId = fallback?.id ?? null
    const detail = `${flight.flightNo} · ${standOf(next, flight.standId)?.code}`
    log(next, 'supervisor', bi('auFlightCancelled'), { TR: detail, EN: detail }, flightId)
    commit(next, fmt(c.msgFlightCancelled, { no: flight.flightNo }), true)
    go(fallback ? `turnaround/${fallback.id}` : 'turnaround')
  }

  const recordDeparture = (flightId: string) => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    const schedule = schedules.get(flightId)!
    flight.status = 'departed'
    flight.offBlocksMinute = Math.max(schedule.elapsed, schedule.finish)
    const delta = flight.offBlocksMinute - flight.plannedGround
    const fallback = next.flights.find(item => item.status === 'turnaround')
    next.activeFlightId = fallback?.id ?? null
    log(next, 'supervisor', bi('auDeparture'), { TR: `${flight.flightNo} · ${delta >= 0 ? '+' : '−'}${Math.abs(delta)} dk`, EN: `${flight.flightNo} · ${delta >= 0 ? '+' : '−'}${Math.abs(delta)} min` }, flightId)
    commit(next, fmt(c.msgDeparture, { no: flight.flightNo, d: signed(delta) }), true)
  }

  const selectFlight = (flightId: string) => {
    const next = clone(state)
    next.activeFlightId = flightId
    commit(next)
    go(`turnaround/${flightId}`)
  }

  /* ------------------------------------------------------------- görevler */

  const saveTask = (flightId: string, form: TaskForm, taskId?: string) => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    const label: Bilingual = form.name === serviceLabels[form.kind][locale] ? serviceLabels[form.kind] : { TR: form.name, EN: form.name }
    if (taskId) {
      const task = taskOf(flight, taskId)!
      Object.assign(task, { kind: form.kind, label, duration: form.duration, dependsOn: form.dependsOn, offset: form.dependsOn.length ? 0 : form.offset, crewId: form.crewId })
    } else {
      flight.tasks.push({ id: uid('tk'), kind: form.kind, label, dependsOn: form.dependsOn, offset: form.dependsOn.length ? 0 : form.offset, duration: form.duration, crewId: form.crewId, status: 'planned' })
    }
    const forecast = clock(scheduleOf(flight, next.delays, nowMs).forecastDepMs)
    const crew = crewOf(next, form.crewId)
    const detail = (loc: Locale) => `${flight.flightNo} · ${label[loc]} · ${form.duration} ${copy[loc].min} · ${crew?.name[loc] ?? ''}`
    log(next, 'coordinator', bi(taskId ? 'auTaskUpdated' : 'auTaskAdded'), { TR: detail('TR'), EN: detail('EN') }, flightId)
    commit(next, fmt(taskId ? c.msgTaskUpdated : c.msgTaskAdded, { name: label[locale], t: forecast }), true)
    setModal(null)
  }

  const deleteTask = (flightId: string, taskId: string) => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    const task = taskOf(flight, taskId)!
    flight.tasks = flight.tasks.filter(item => item.id !== taskId).map(item => ({ ...item, dependsOn: item.dependsOn.filter(id => id !== taskId) }))
    next.delays = next.delays.filter(item => item.taskId !== taskId)
    log(next, 'coordinator', bi('auTaskDeleted'), { TR: `${flight.flightNo} · ${task.label.TR}`, EN: `${flight.flightNo} · ${task.label.EN}` }, flightId)
    commit(next, fmt(c.msgTaskDeleted, { name: task.label[locale] }), true)
  }

  const transitionTask = (flightId: string, taskId: string, to: 'running' | 'done') => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    const task = taskOf(flight, taskId)!
    const row = schedules.get(flightId)!.rows.find(item => item.task.id === taskId)!
    const minute = schedules.get(flightId)!.elapsed
    if (to === 'running') {
      task.status = 'running'
      task.actualStart = minute
    } else {
      task.status = 'done'
      task.actualStart = task.actualStart ?? Math.min(row.start, minute)
      task.actualEnd = Math.max(minute, task.actualStart)
    }
    const forecast = clock(scheduleOf(flight, next.delays, nowMs).forecastDepMs)
    const detail = (loc: Locale) => `${flight.flightNo} · ${task.label[loc]} · ${copy[loc].min === 'dk' ? `${minute}. dk` : `min ${minute}`}`
    log(next, 'coordinator', bi(to === 'running' ? 'auTaskStarted' : 'auTaskDone'), { TR: detail('TR'), EN: detail('EN') }, flightId)
    commit(next, fmt(to === 'running' ? c.msgTaskStarted : c.msgTaskDone, { name: task.label[locale], t: forecast }), true)
  }

  /* ------------------------------------------------------------ gecikmeler */

  const saveDelay = (flightId: string, form: DelayForm, delayId?: string) => {
    const next = clone(state)
    const flight = flightOf(next, flightId)!
    const task = taskOf(flight, form.taskId)!
    const note: Bilingual = { TR: form.note, EN: form.note }
    if (delayId) {
      const record = next.delays.find(item => item.id === delayId)!
      Object.assign(record, { taskId: form.taskId, minutes: form.minutes, reason: form.reason, note })
    } else {
      next.delays.push({ id: uid('dl'), flightId, taskId: form.taskId, minutes: form.minutes, reason: form.reason, note, recordedAt: new Date().toISOString(), by: 'coordinator' })
    }
    const forecast = clock(scheduleOf(flight, next.delays, nowMs).forecastDepMs)
    const detail = (loc: Locale) => `${flight.flightNo} · ${task.label[loc]} · +${form.minutes} ${copy[loc].min} · ${reasonLabels[form.reason][loc]}`
    log(next, 'coordinator', bi(delayId ? 'auDelayUpdated' : 'auDelayAdded'), { TR: detail('TR'), EN: detail('EN') }, flightId)
    commit(next, fmt(delayId ? c.msgDelayUpdated : c.msgDelayAdded, { m: form.minutes, r: reasonLabels[form.reason][locale], t: forecast }), true)
    setModal(null)
  }

  const deleteDelay = (delayId: string) => {
    const next = clone(state)
    const record = next.delays.find(item => item.id === delayId)!
    const flight = flightOf(next, record.flightId)!
    const task = taskOf(flight, record.taskId)
    next.delays = next.delays.filter(item => item.id !== delayId)
    const forecast = clock(scheduleOf(flight, next.delays, nowMs).forecastDepMs)
    const detail = (loc: Locale) => `${flight.flightNo} · ${task?.label[loc] ?? ''} · −${record.minutes} ${copy[loc].min}`
    log(next, 'coordinator', bi('auDelayDeleted'), { TR: detail('TR'), EN: detail('EN') }, flight.id)
    commit(next, fmt(c.msgDelayDeleted, { t: forecast }), true)
  }

  const reset = () => {
    setState(resetKalkisState())
    setTick(0)
    setModal(null)
    setNotice({ text: c.resetDone })
    go('turnaround')
  }

  /* --------------------------------------------------------------- parçalar */

  const primaryAction = () => {
    if (view === 'turnaround' && current && current.status === 'turnaround') return { label: c.addTask, run: () => setModal({ type: 'task', flightId: current.id }) }
    if (view === 'delays' && current && current.status === 'turnaround') return { label: c.addDelay, run: () => setModal({ type: 'delay', flightId: current.id }) }
    return { label: c.addFlight, run: () => setModal({ type: 'flight' }) }
  }
  const primary = primaryAction()

  /* ------------------------------------------------------------- ekranlar */

  const renderTurnaround = () => {
    if (!current || !currentSchedule) {
      return (
        <>
          <section className="kl-hero dk-rise" style={stagger(0)}>
            <div><span>{c.tEyebrow}</span><h1>{c.tTitle}</h1><p>{c.tLead}</p></div>
          </section>
          <section className="kl-panel dk-rise" style={stagger(1)}>
            <Empty title={c.noFlight} detail={c.noFlightHint} action={<button className="kl-btn primary" onClick={() => setModal({ type: 'flight' })}><Icon name="plus" size={14} />{c.addFlight}</button>} />
          </section>
        </>
      )
    }
    const flight = current
    const s = currentSchedule
    const frozen = flight.status !== 'turnaround'
    const stand = standOf(state, flight.standId)
    const allDone = !frozen && s.rows.every(row => row.state === 'done')
    const flightDelays = state.delays.filter(item => item.flightId === flight.id).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
    const flightAudit = state.audit.filter(item => item.flightId === flight.id).slice(0, 8)
    const switchOptions = [...activeFlights, ...(frozen ? [flight] : [])].map(item => ({
      value: item.id, label: `${standOf(state, item.standId)?.code} · ${item.flightNo}`, hint: item.aircraft
    }))

    return (
      <>
        <section className="kl-hero is-row dk-rise" style={stagger(0)}>
          <div>
            <span>{t(state.airport).toLocaleUpperCase(tag)} · {stand?.code} · {flight.flightNo} · {flight.aircraft}</span>
            <h1>{c.tTitle}</h1>
            <p>{frozen ? c.departedNote : c.tLead}</p>
          </div>
          <div className="kl-hero-actions">
            <Select label={c.flight} hideLabel value={flight.id} options={switchOptions} onChange={selectFlight} placeholder={c.select} className="kl-switch" />
            {!frozen && <button className="kl-btn" onClick={() => setModal({ type: 'flight', flightId: flight.id })}><Icon name="pencil" size={14} />{c.editFlight}</button>}
            {!frozen && <button className="kl-btn danger" onClick={() => cancelFlight(flight.id)}><Icon name="trash" size={14} />{c.cancelFlight}</button>}
            {allDone && <button className="kl-btn primary" onClick={() => recordDeparture(flight.id)}><Icon name="plane" size={14} />{c.recordDeparture}</button>}
          </div>
        </section>

        <section className="kl-kpis">
          <Kpi index={0} title={c.elapsed} value={s.elapsed} unit={c.min} meter={s.elapsed / s.span} />
          <Kpi index={1} title={c.planned} value={flight.plannedGround} unit={c.min} tone={s.overrun > 0 ? 'is-risk' : ''} foot={s.overrun > 0 ? `+${s.overrun} ${c.min} ${c.overrun}` : `${c.std} ${clock(s.plannedDepMs)}`} />
          <Kpi index={2} title={c.etd} value={clock(s.forecastDepMs)} tone={s.risk === 'delayed' ? 'is-late' : s.risk === 'atRisk' ? 'is-risk' : ''} foot={<><RiskChip locale={locale} risk={s.risk} status={flight.status} /> {s.overrun > 0 ? signed(s.overrun) : ''}</>} />
          <Kpi index={3} title={c.remaining} value={frozen ? '—' : s.remaining} unit={frozen ? undefined : c.min} foot={`${s.rows.filter(row => row.state === 'done').length}/${s.rows.length} · ${s.running} ${c.active.toLocaleLowerCase(tag)}`} />
          <Kpi index={4} title={c.riskyFlights} value={summary.risky} tone={summary.risky ? 'is-risk' : ''} foot={`${summary.active} ${c.ofActive}`} />
          <Kpi index={5} title={c.delayToday} value={summary.delayMinutesToday} unit={c.min} foot={`${summary.delayCountToday} ${c.records}`} />
        </section>

        <section className="kl-stage dk-rise" style={stagger(2)}>
          <div className="kl-stage-head">
            <div><span>{c.tEyebrow}</span><h2>{c.timeline}</h2><p>{frozen ? c.departedNote : allDone ? c.allDone : c.clickHint}</p></div>
            {!frozen && (
              <div className="kl-stage-actions">
                <button className="kl-btn" onClick={() => setModal({ type: 'task', flightId: flight.id })}><Icon name="plus" size={14} />{c.addTask}</button>
                <button className="kl-btn accent" onClick={() => setModal({ type: 'delay', flightId: flight.id })}><Icon name="clock" size={14} />{c.addDelay}</button>
              </div>
            )}
          </div>
          <Timeline
            locale={locale} state={state} schedule={s} frozen={frozen}
            onBar={taskId => setModal({ type: 'delay', flightId: flight.id, taskId })}
            onStart={taskId => transitionTask(flight.id, taskId, 'running')}
            onComplete={taskId => transitionTask(flight.id, taskId, 'done')}
            onEdit={taskId => setModal({ type: 'task', flightId: flight.id, taskId })}
            onDelete={taskId => deleteTask(flight.id, taskId)}
          />
          <p className="kl-chain">{c.chainNote}</p>
        </section>

        <section className="kl-split">
          <article className="kl-panel dk-rise" style={stagger(3)}>
            <header className="kl-panel-head"><h2>{c.flightDelays}</h2><b>{flightDelays.reduce((sum, item) => sum + item.minutes, 0)} {c.min}</b></header>
            {flightDelays.length ? (
              <div className="kl-table-wrap">
                <table className="kl-table is-compact">
                  <thead><tr><th>{c.time}</th><th>{c.service}</th><th>{c.reason}</th><th className="is-num">{c.minutes}</th><th className="is-num">{c.impact}</th><th>{c.note}</th><th className="is-actions"><span className="sr-only">{c.actions}</span></th></tr></thead>
                  <tbody>
                    {flightDelays.map((item, index) => {
                      const task = taskOf(flight, item.taskId)
                      const impact = impactOf(flight, state.delays, nowMs, item.id)
                      return (
                        <tr key={item.id} className="dk-row" style={stagger(index)}>
                          <td className="is-mono">{when(item.recordedAt)}</td>
                          <td><b>{task ? t(task.label) : '—'}</b></td>
                          <td><span className={`kl-reason is-${item.reason}`}>{t(reasonLabels[item.reason])}</span></td>
                          <td className="is-num is-late">+{item.minutes}</td>
                          <td className={`is-num ${impact ? 'is-late' : 'is-muted'}`}>{impact ? `+${impact}` : c.absorbedShort}</td>
                          <td className="is-note">{t(item.note)}</td>
                          <td className="is-actions">
                            {!frozen && <button className="kl-icon" onClick={() => setModal({ type: 'delay', flightId: flight.id, delayId: item.id })} aria-label={c.edit} title={c.edit}><Icon name="pencil" size={14} /></button>}
                            {!frozen && <button className="kl-icon danger" onClick={() => deleteDelay(item.id)} aria-label={c.remove} title={c.remove}><Icon name="trash" size={14} /></button>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty title={c.noFlightDelays} detail={c.noFlightDelaysHint} />}
          </article>

          <aside className="kl-panel dk-rise" style={stagger(4)}>
            <header className="kl-panel-head"><h2>{c.recent}</h2><button className="kl-link" onClick={() => go('audit')}>{c.nav.audit} <Icon name="arrow" size={13} /></button></header>
            {flightAudit.length ? (
              <ol className="kl-ledger">
                {flightAudit.map((entry, index) => (
                  <li key={entry.id} className="dk-row" style={stagger(index)}>
                    <b>{t(entry.title)}</b>
                    <p>{t(entry.detail)}</p>
                    <small>{actorLabel(entry.actor)} · {when(entry.at)}</small>
                  </li>
                ))}
              </ol>
            ) : <Empty title={c.noRecent} />}
          </aside>
        </section>
      </>
    )
  }

  const renderStands = () => {
    const cards = state.stands.map(stand => {
      const flight = occupied.get(stand.id)
      const schedule = flight ? schedules.get(flight.id) : undefined
      return { stand, flight, schedule }
    }).sort((a, b) => {
      if (!a.schedule || !b.schedule) return a.schedule ? -1 : b.schedule ? 1 : a.stand.code.localeCompare(b.stand.code)
      return standSort === 'risk'
        ? RISK_RANK[b.schedule.risk] - RISK_RANK[a.schedule.risk] || a.schedule.forecastDepMs - b.schedule.forecastDepMs
        : a.schedule.forecastDepMs - b.schedule.forecastDepMs
    })
    const board = state.flights
      .filter(flight => flight.status !== 'cancelled')
      .map(flight => ({ flight, s: schedules.get(flight.id)! }))
      .sort((a, b) => (a.flight.status === b.flight.status ? a.s.forecastDepMs - b.s.forecastDepMs : a.flight.status === 'turnaround' ? -1 : 1))

    return (
      <>
        <section className="kl-hero is-row dk-rise" style={stagger(0)}>
          <div><span>{c.sEyebrow} · {t(state.airport).toLocaleUpperCase(tag)}</span><h1>{c.sTitle}</h1><p>{c.sLead}</p></div>
          <div className="kl-hero-actions">
            <div className="kl-seg" role="group" aria-label={c.sortBy}>
              <button className={standSort === 'departure' ? 'is-on' : ''} aria-pressed={standSort === 'departure'} onClick={() => setStandSort('departure')}>{c.byDeparture}</button>
              <button className={standSort === 'risk' ? 'is-on' : ''} aria-pressed={standSort === 'risk'} onClick={() => setStandSort('risk')}>{c.byRisk}</button>
            </div>
            <button className="kl-btn primary" onClick={() => setModal({ type: 'flight' })}><Icon name="plus" size={14} />{c.addFlight}</button>
          </div>
        </section>

        <section className="kl-kpis is-four">
          <Kpi index={0} title={c.activeFlights} value={summary.active} foot={`${state.stands.length} ${c.stand.toLocaleLowerCase(tag)}`} />
          <Kpi index={1} title={c.riskyFlights} value={summary.risky} tone={summary.risky ? 'is-risk' : ''} foot={summary.risky ? riskLabel('atRisk') + ' / ' + riskLabel('delayed') : riskLabel('onTime')} />
          <Kpi index={2} title={c.freeStands} value={summary.free} foot={state.stands.filter(stand => !occupied.has(stand.id)).map(stand => stand.code).join(' · ') || '—'} />
          <Kpi index={3} title={c.delayToday} value={summary.delayMinutesToday} unit={c.min} foot={`${summary.delayCountToday} ${c.records}`} />
        </section>

        <section className="kl-stand-grid">
          {cards.map(({ stand, flight, schedule }, index) => (
            flight && schedule ? (
              <article key={stand.id} className={`kl-stand dk-rise is-${schedule.risk}`} style={stagger(index + 1)}>
                <header>
                  <div><b>{stand.code}</b><small>{flight.flightNo} · {flight.aircraft}</small></div>
                  <RiskChip locale={locale} risk={schedule.risk} />
                </header>
                <p className="kl-stand-route">{flight.route} · {crewOf(state, flight.crewId)?.name[locale]}</p>
                <div className="kl-stand-meter">
                  <b className="dk-num">{schedule.elapsed}<em>/ {flight.plannedGround} {c.min}</em></b>
                  <i className="kl-meter"><u style={{ width: `${Math.min(100, (schedule.elapsed / flight.plannedGround) * 100)}%` }} /></i>
                </div>
                <dl className="kl-stand-facts">
                  <div><dt>{c.std}</dt><dd className="dk-num">{clock(schedule.plannedDepMs)}</dd></div>
                  <div><dt>{c.etd}</dt><dd className={`dk-num ${schedule.overrun > 0 ? 'is-late' : ''}`}>{clock(schedule.forecastDepMs)}</dd></div>
                  <div><dt>{c.delta}</dt><dd className={`dk-num ${schedule.overrun > 0 ? 'is-late' : 'is-ok'}`}>{signed(minutesBetween(schedule.plannedDepMs, schedule.forecastDepMs))}</dd></div>
                  <div><dt>{c.nextTask}</dt><dd>{schedule.next ? t(schedule.next.task.label) : schedule.rows.every(row => row.state === 'done') ? c.done : c.active}</dd></div>
                </dl>
                <footer>
                  <button className="kl-btn" onClick={() => selectFlight(flight.id)}>{c.open} <Icon name="arrow" size={14} /></button>
                  <button className="kl-icon" onClick={() => setModal({ type: 'delay', flightId: flight.id })} aria-label={`${flight.flightNo}: ${c.addDelay}`} title={c.addDelay}><Icon name="clock" size={15} /></button>
                </footer>
              </article>
            ) : (
              <article key={stand.id} className="kl-stand is-empty dk-rise" style={stagger(index + 1)}>
                <header>
                  <div><b>{stand.code}</b><small>{c.emptyStand}</small></div>
                  <span className="kl-chip is-empty">{c.emptyStandHint}</span>
                </header>
                <div className="kl-stand-blank" aria-hidden="true"><Icon name="plane" size={26} /></div>
                <footer>
                  <button className="kl-btn primary" onClick={() => setModal({ type: 'flight', standId: stand.id })}><Icon name="plus" size={14} />{c.assign}</button>
                </footer>
              </article>
            )
          ))}
        </section>

        <section className="kl-panel dk-rise" style={stagger(8)}>
          <header className="kl-panel-head"><div><h2>{c.board}</h2><small>{c.boardLead}</small></div><b>{board.length}</b></header>
          <div className="kl-table-wrap">
            <table className="kl-table">
              <thead><tr><th>{c.flight}</th><th>{c.stand}</th><th>{c.route}</th><th className="is-num">{c.std}</th><th className="is-num">{c.etd}</th><th className="is-num">{c.delta}</th><th>{c.progress}</th><th>{c.status}</th><th className="is-actions"><span className="sr-only">{c.actions}</span></th></tr></thead>
              <tbody>
                {board.map(({ flight, s }, index) => {
                  const doneCount = s.rows.filter(row => row.state === 'done').length
                  const delta = minutesBetween(s.plannedDepMs, s.forecastDepMs)
                  return (
                    <tr key={flight.id} className={`dk-row${flight.status === 'departed' ? ' is-dim' : ''}`} style={stagger(index)}>
                      <td><b>{flight.flightNo}</b><small>{flight.aircraft}</small></td>
                      <td className="is-mono">{standOf(state, flight.standId)?.code}</td>
                      <td className="is-route">{flight.route}</td>
                      <td className="is-num">{clock(s.plannedDepMs)}</td>
                      <td className={`is-num ${delta > 0 && flight.status === 'turnaround' ? 'is-late' : ''}`}>{clock(s.forecastDepMs)}</td>
                      <td className={`is-num ${delta > 0 ? 'is-late' : 'is-ok'}`}>{signed(delta)}</td>
                      <td><div className="kl-progress"><i className="kl-meter"><u style={{ width: `${(doneCount / Math.max(1, s.rows.length)) * 100}%` }} /></i><span className="dk-num">{doneCount}/{s.rows.length}</span></div></td>
                      <td><RiskChip locale={locale} risk={s.risk} status={flight.status} /></td>
                      <td className="is-actions"><button className="kl-link" onClick={() => selectFlight(flight.id)}>{c.open} <Icon name="arrow" size={13} /></button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </>
    )
  }

  const delayRows = useMemo(() => state.delays.map(item => {
    const flight = flightOf(state, item.flightId)
    const task = flight ? taskOf(flight, item.taskId) : undefined
    return { item, flight, task, impact: flight ? impactOf(flight, state.delays, nowMs, item.id) : 0 }
  }), [state, nowMs])

  const filteredDelays = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(tag)
    return delayRows.filter(({ item, flight, task }) => {
      if (reasonFilter !== 'all' && item.reason !== reasonFilter) return false
      if (flightFilter !== 'all' && item.flightId !== flightFilter) return false
      if (serviceFilter !== 'all' && task?.kind !== serviceFilter) return false
      if (!needle) return true
      const hay = `${flight?.flightNo ?? ''} ${task ? t(task.label) : ''} ${t(item.note)} ${t(reasonLabels[item.reason])}`.toLocaleLowerCase(tag)
      return hay.includes(needle)
    })
  }, [delayRows, query, reasonFilter, flightFilter, serviceFilter, tag, locale]) // eslint-disable-line react-hooks/exhaustive-deps

  const delaySort = useSort(filteredDelays, {
    time: row => row.item.recordedAt,
    flight: row => row.flight?.flightNo ?? '',
    service: row => (row.task ? t(row.task.label) : ''),
    reason: row => t(reasonLabels[row.item.reason]),
    minutes: row => row.item.minutes,
    impact: row => row.impact,
    by: row => actorLabel(row.item.by)
  }, { key: 'time', direction: 'desc' })

  const renderDelays = () => {
    const total = delayRows.reduce((sum, row) => sum + row.item.minutes, 0)
    const reaching = delayRows.reduce((sum, row) => sum + row.impact, 0)
    const byReason = reasonOrder.map(reason => {
      const rows = delayRows.filter(row => row.item.reason === reason)
      return { reason, minutes: rows.reduce((sum, row) => sum + row.item.minutes, 0), count: rows.length }
    }).filter(item => item.count > 0).sort((a, b) => b.minutes - a.minutes)
    const filtered = query || reasonFilter !== 'all' || flightFilter !== 'all' || serviceFilter !== 'all'
    const clearFilters = () => { setQuery(''); setReasonFilter('all'); setFlightFilter('all'); setServiceFilter('all') }
    const flightOptions = [{ value: 'all', label: c.allFlights }, ...state.flights.filter(flight => state.delays.some(item => item.flightId === flight.id)).map(flight => ({ value: flight.id, label: flight.flightNo, hint: standOf(state, flight.standId)?.code }))]
    const serviceOptions = [{ value: 'all', label: c.allServices }, ...serviceOrder.filter(kind => kind !== 'custom').map(kind => ({ value: kind, label: t(serviceLabels[kind]) }))]

    return (
      <>
        <section className="kl-hero is-row dk-rise" style={stagger(0)}>
          <div><span>{c.dEyebrow} · {state.delays.length}</span><h1>{c.dTitle}</h1><p>{c.dLead}</p></div>
          <div className="kl-hero-actions">
            <button className="kl-btn primary" disabled={!current || current.status !== 'turnaround'} onClick={() => current && setModal({ type: 'delay', flightId: current.id })}><Icon name="plus" size={14} />{c.addDelay}</button>
          </div>
        </section>

        <section className="kl-delay-summary">
          <Kpi index={0} title={c.totalLogged} value={total} unit={c.min} foot={`${delayRows.length} ${c.records}`} />
          <Kpi index={1} title={c.toDeparture} value={reaching} unit={c.min} tone={reaching ? 'is-late' : ''} foot={total ? (locale === 'TR' ? `%${Math.round((reaching / total) * 100)}` : `${Math.round((reaching / total) * 100)}%`) : '—'} />
          <Kpi index={2} title={c.absorbed} value={Math.max(0, total - reaching)} unit={c.min} tone="is-ok" foot={total ? (locale === 'TR' ? `%${Math.round(((total - reaching) / total) * 100)}` : `${Math.round(((total - reaching) / total) * 100)}%`) : '—'} />
          <article className="kl-kpi kl-reasons dk-rise" style={stagger(3)}>
            <span>{c.byReason}</span>
            {byReason.length ? (
              <>
                <div className="kl-reason-bar" role="img" aria-label={byReason.map(item => `${t(reasonLabels[item.reason])} ${item.minutes} ${c.min}`).join(', ')}>
                  {byReason.map(item => <i key={item.reason} className={`is-${item.reason}`} style={{ flexGrow: item.minutes }} title={`${t(reasonLabels[item.reason])} · ${item.minutes} ${c.min}`} />)}
                </div>
                <ul className="kl-reason-legend">
                  {byReason.map(item => (
                    <li key={item.reason}>
                      <button type="button" className={reasonFilter === item.reason ? 'is-on' : ''} onClick={() => setReasonFilter(reasonFilter === item.reason ? 'all' : item.reason)} aria-pressed={reasonFilter === item.reason}>
                        <i className={`is-${item.reason}`} /><span>{t(reasonLabels[item.reason])}</span><b className="dk-num">{item.minutes}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : <small>—</small>}
          </article>
        </section>

        <section className="kl-panel dk-rise" style={stagger(4)}>
          <div className="kl-filters">
            <label className="kl-search">
              <Icon name="search" size={15} />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={c.search} aria-label={c.search} />
            </label>
            <Select label={c.reason} hideLabel value={reasonFilter} onChange={setReasonFilter} placeholder={c.select} options={[{ value: 'all', label: c.allReasons }, ...reasonOrder.map(reason => ({ value: reason, label: t(reasonLabels[reason]) }))]} />
            <Select label={c.flight} hideLabel value={flightFilter} onChange={setFlightFilter} placeholder={c.select} options={flightOptions} />
            <Select label={c.service} hideLabel value={serviceFilter} onChange={setServiceFilter} placeholder={c.select} options={serviceOptions} />
            {filtered && <button className="kl-btn tiny" onClick={clearFilters}>{c.clearFilters}</button>}
            <span className="kl-count dk-num">{delaySort.sorted.length} / {state.delays.length} {c.shown}</span>
          </div>
          {delaySort.sorted.length ? (
            <div className="kl-table-wrap">
              <table className="kl-table">
                <thead>
                  <tr>
                    <SortHeader sortKey="time" sort={delaySort.sort} onToggle={delaySort.toggle}>{c.time}</SortHeader>
                    <SortHeader sortKey="flight" sort={delaySort.sort} onToggle={delaySort.toggle}>{c.flight}</SortHeader>
                    <SortHeader sortKey="service" sort={delaySort.sort} onToggle={delaySort.toggle}>{c.service}</SortHeader>
                    <SortHeader sortKey="reason" sort={delaySort.sort} onToggle={delaySort.toggle}>{c.reason}</SortHeader>
                    <SortHeader sortKey="minutes" sort={delaySort.sort} onToggle={delaySort.toggle} align="right">{c.minutes}</SortHeader>
                    <SortHeader sortKey="impact" sort={delaySort.sort} onToggle={delaySort.toggle} align="right">{c.impact}</SortHeader>
                    <th>{c.note}</th>
                    <SortHeader sortKey="by" sort={delaySort.sort} onToggle={delaySort.toggle}>{c.by}</SortHeader>
                    <th className="is-actions"><span className="sr-only">{c.actions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {delaySort.sorted.map(({ item, flight, task, impact }, index) => {
                    const editable = flight?.status === 'turnaround'
                    return (
                      <tr key={item.id} className="dk-row" style={stagger(index)}>
                        <td className="is-mono">{when(item.recordedAt)}</td>
                        <td><b>{flight?.flightNo ?? '—'}</b><small>{flight ? `${standOf(state, flight.standId)?.code} · ${flight.aircraft}` : ''}</small></td>
                        <td>{task ? t(task.label) : '—'}</td>
                        <td><span className={`kl-reason is-${item.reason}`}>{t(reasonLabels[item.reason])}</span></td>
                        <td className="is-num is-late">+{item.minutes}</td>
                        <td className={`is-num ${impact ? 'is-late' : 'is-muted'}`}>{impact ? `+${impact}` : c.absorbedShort}</td>
                        <td className="is-note">{t(item.note)}</td>
                        <td><small>{actorLabel(item.by)}</small></td>
                        <td className="is-actions">
                          {flight && <button className="kl-icon" onClick={() => selectFlight(flight.id)} aria-label={`${flight.flightNo}: ${c.openTimeline}`} title={c.openTimeline}><Icon name="arrow" size={14} /></button>}
                          {editable && <button className="kl-icon" onClick={() => setModal({ type: 'delay', flightId: flight!.id, delayId: item.id })} aria-label={c.edit} title={c.edit}><Icon name="pencil" size={14} /></button>}
                          {editable && <button className="kl-icon danger" onClick={() => deleteDelay(item.id)} aria-label={c.remove} title={c.remove}><Icon name="trash" size={14} /></button>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title={state.delays.length ? c.noDelays : c.noDelaysAtAll} detail={c.noDelaysHint}
              action={filtered ? <button className="kl-btn" onClick={clearFilters}>{c.clearFilters}</button> : undefined} />
          )}
        </section>
      </>
    )
  }

  const renderAudit = () => {
    const needle = auditQuery.trim().toLocaleLowerCase(tag)
    const rows = state.audit.filter(entry => {
      if (actorFilter !== 'all' && entry.actor !== actorFilter) return false
      if (!needle) return true
      return `${t(entry.title)} ${t(entry.detail)} ${actorLabel(entry.actor)}`.toLocaleLowerCase(tag).includes(needle)
    })
    return (
      <>
        <section className="kl-hero is-row dk-rise" style={stagger(0)}>
          <div><span>{c.aEyebrow} · {state.audit.length}</span><h1>{c.aTitle}</h1><p>{c.aLead}</p></div>
        </section>
        <section className="kl-panel dk-rise" style={stagger(1)}>
          <div className="kl-filters">
            <label className="kl-search">
              <Icon name="search" size={15} />
              <input type="search" value={auditQuery} onChange={event => setAuditQuery(event.target.value)} placeholder={c.aSearch} aria-label={c.aSearch} />
            </label>
            <Select label={c.by} hideLabel value={actorFilter} onChange={setActorFilter} placeholder={c.select}
              options={[{ value: 'all', label: c.allActors }, { value: 'supervisor', label: c.supervisor }, { value: 'coordinator', label: c.coordinator }]} />
            <span className="kl-count dk-num">{rows.length} / {state.audit.length} {c.shown}</span>
          </div>
          {rows.length ? (
            <ol className="kl-audit">
              {rows.map((entry, index) => {
                const flight = flightOf(state, entry.flightId)
                return (
                  <li key={entry.id} className="dk-row" style={stagger(index)}>
                    <time className="is-mono" dateTime={entry.at}>{when(entry.at)}</time>
                    <span className={`kl-actor is-${entry.actor}`}>{actorLabel(entry.actor)}</span>
                    <div><b>{t(entry.title)}</b><p>{t(entry.detail)}</p></div>
                    {flight ? <button className="kl-link" onClick={() => selectFlight(flight.id)}>{flight.flightNo} <Icon name="arrow" size={13} /></button> : <span />}
                  </li>
                )
              })}
            </ol>
          ) : <Empty title={c.noAudit} detail={c.noAuditHint} />}
        </section>
      </>
    )
  }

  const content = view === 'stands' ? renderStands() : view === 'delays' ? renderDelays() : view === 'audit' ? renderAudit() : renderTurnaround()
  const modalFlight = modal && 'flightId' in modal && modal.flightId ? flightOf(state, modal.flightId) : undefined

  return (
    <div className="kl-app dk" lang={locale === 'TR' ? 'tr' : 'en'}>
      <header className="kl-header">
        <button className="kl-brand" onClick={() => go('turnaround')} aria-label={c.brand}>
          <i aria-hidden="true"><Icon name="plane" size={18} /></i>
          <span><b>{c.brand}</b><small>{c.tagline}</small></span>
        </button>
        <nav aria-label={c.navLabel}>
          {NAV.map(key => (
            <button key={key} className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined} onClick={() => go(key)}>
              <Icon name={key} size={15} />{c.nav[key]}
              {key === 'stands' && summary.risky > 0 && <i className="kl-badge">{summary.risky}</i>}
            </button>
          ))}
        </nav>
        <div className="kl-tools">
          <span className="kl-clock dk-num" title={c.clock}><Icon name="clock" size={13} />{c.now} {clock(nowMs)}</span>
          <button className="kl-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')} aria-label={c.lang}>
            <b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span>
          </button>
          <button className="kl-btn tiny kl-reset" onClick={reset} aria-label={c.reset} title={c.reset}><Icon name="reset" size={13} /><span>{c.reset}</span></button>
          <button className="kl-btn primary" onClick={primary.run}><Icon name="plus" size={14} />{primary.label}</button>
        </div>
      </header>

      <main className="kl-main" key={view + (route[1] || '')}>
        <div className="dk-swap">{content}</div>
      </main>

      {notice && createPortal((
        <div className="kl-scope dk">
          <div className="kl-notice dk-rise" role="status">
            <Icon name="check" size={15} />
            <span>{notice.text}</span>
            {notice.undo && <button type="button" className="kl-undo" onClick={undo}>{c.undo}</button>}
          </div>
        </div>
      ), document.body)}

      {modal?.type === 'flight' && (
        <FlightModal locale={locale} state={state} nowMs={nowMs} initial={modalFlight} presetStandId={modal.standId}
          onClose={() => setModal(null)} onSave={form => saveFlight(form, modal.flightId)} />
      )}
      {modal?.type === 'task' && modalFlight && (
        <TaskModal locale={locale} state={state} flight={modalFlight} initial={modal.taskId ? taskOf(modalFlight, modal.taskId) : undefined}
          onClose={() => setModal(null)} onSave={form => saveTask(modalFlight.id, form, modal.taskId)} />
      )}
      {modal?.type === 'delay' && modalFlight && (
        <DelayModal locale={locale} flight={modalFlight} delays={state.delays} nowMs={nowMs} presetTaskId={modal.taskId}
          initial={modal.delayId ? state.delays.find(item => item.id === modal.delayId) : undefined}
          onClose={() => setModal(null)} onSave={form => saveDelay(modalFlight.id, form, modal.delayId)} />
      )}
    </div>
  )
}
