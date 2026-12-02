import React, { useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { stagger } from '../demo-kit/motion'
import { Empty, Select } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { WindField } from './WindField'
import { copy } from './copy'
import { useFormat } from './format'
import {
  CloseEventForm, CommissionForm, CompleteOrderForm, CurtailForm, EventForm, NoteForm, PlanForm, ThresholdForm,
  type CompletePayload, type EventPayload, type PlanPayload
} from './forms'
import {
  estimateLoss, eventHours, eventOf, fleetTotals, hoursBetween, liveTurbines, nextId, nextWorkOrderCode, orderOf, stamp, syncTurbine, todayISO, turbineLoss, turbineOf,
  type LiveTurbine
} from './metrics'
import { Icon, KindPill, OrderPill, OutputChart, PowerCurve, Rotor, StatusPill } from './panels'
import { loadYelkovanState, resetYelkovanState, saveYelkovanState } from './store'
import type { Actor, AuditEntry, EventKind, FarmEvent, Locale, TurbineStatus, WorkOrder, WorkOrderStatus, YelkovanState } from './types'

const NAV = ['overview', 'turbines', 'events', 'maintenance'] as const
type View = (typeof NAV)[number]

type Dialog =
  | { type: 'event'; eventId?: string; turbineId?: string }
  | { type: 'closeEvent'; eventId: string }
  | { type: 'plan'; turbineId?: string }
  | { type: 'curtail'; turbineId: string }
  | { type: 'commission'; turbineId: string }
  | { type: 'note'; turbineId: string }
  | { type: 'thresholds'; turbineId: string }
  | { type: 'complete'; orderId: string }

const STATUSES: TurbineStatus[] = ['running', 'curtailed', 'fault', 'maintenance']
const OPERATOR: Actor = 'operator'

export function YelkovanApp({ initialPath = 'overview' }: { initialPath?: string }) {
  const [locale, setLocale] = usePref<Locale>('yelkovan.locale', 'TR')
  const [state, setState] = useState<YelkovanState>(() => loadYelkovanState())
  const [path, setPath] = useState(initialPath || 'overview')
  const [tick, setTick] = useState(0)
  const [notice, setNotice] = useState<{ text: string; undo?: YelkovanState } | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [auditAll, setAuditAll] = useState(false)
  const [query, setQuery] = useState('')
  const [kindFilter, setKindFilter] = useState('all')
  const [turbineFilter, setTurbineFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [orderFilter, setOrderFilter] = useState<'all' | WorkOrderStatus>('all')
  // İlk kareden itibaren bilinir: rüzgâr alanı ve rotorlar yanlışlıkla başlamaz
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  // Canlılık hissi için yavaş nabız: ağır hesap yok, yalnız rüzgârda küçük salınım.
  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => setTick(value => value + 1), 2600)
    return () => window.clearInterval(timer)
  }, [reduced])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const c = copy[locale]
  const f = useFormat(locale)
  const today = todayISO()
  const now = Date.now()
  const route = path.split('/').filter(Boolean)
  const view: View = (NAV as readonly string[]).includes(route[0]) ? (route[0] as View) : 'overview'

  const live = useMemo(() => liveTurbines(state, tick), [state, tick])
  const totals = useMemo(() => fleetTotals(live, state, now), [live, state, now])
  const selected = (view === 'turbines' && live.find(item => item.id === route[1])) || live.find(item => item.status === 'fault') || live[0]
  const openEvents = state.events.filter(item => item.status === 'open')

  const navigate = (next: string) => {
    setPath(next)
    history.pushState({ demo: 'yelkovan' }, '', `#/demo/yelkovan/${next}`)
    // Demo kabuğun kendi kaydırma yüzeyinde açılır; pencere değil o yüzey başa sarılır
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.demo-modal-content')?.scrollTo({ top: 0 }))
  }

  /* --------------------------------------------------------------- store */

  const clone = (value: YelkovanState): YelkovanState => JSON.parse(JSON.stringify(value))

  const commit = (next: YelkovanState, message?: string, undoable = false) => {
    const previous = undoable ? state : undefined
    next.lastUpdated = stamp()
    setState(next)
    saveYelkovanState(next)
    if (message) setNotice({ text: message, undo: previous })
    setDialog(null)
  }

  const undo = () => {
    if (!notice?.undo) return
    const previous = notice.undo
    setState(previous)
    saveYelkovanState(previous)
    setNotice({ text: c.toast.undone })
  }

  const log = (next: YelkovanState, title: string, detail: string, turbineId?: string, actor: Actor = OPERATOR) => {
    next.audit.unshift({ id: nextId('au'), at: stamp(), actor, title, detail, turbineId })
  }

  const codeOf = (next: YelkovanState, turbineId: string) => turbineOf(next, turbineId)?.code ?? turbineId

  /** Açık olayı kapatır; kayıp elle düzeltilmediyse gerçek süreye göre yeniden hesaplanır */
  const closeOpenEvent = (next: YelkovanState, event: FarmEvent, note: string, loss?: number) => {
    event.status = 'closed'
    event.endAt = stamp()
    event.closeNote = note
    const turbine = turbineOf(next, event.turbineId)
    if (loss !== undefined) event.energyLoss = loss
    else if (!event.manualLoss && turbine) event.energyLoss = estimateLoss(turbine, event.kind, hoursBetween(event.startAt, Date.now()), next.expectedCapacity, turbine.curtailPercent)
  }

  const addResume = (next: YelkovanState, turbineId: string, detail: string) => {
    const at = stamp()
    next.events.unshift({ id: nextId('evt'), turbineId, kind: 'resume', status: 'closed', startAt: at, endAt: at, title: locale === 'TR' ? 'Türbin devreye alındı' : 'Turbine returned to service', detail, energyLoss: 0 })
  }

  /* ------------------------------------------------------------- işlemler */

  const saveEvent = (payload: EventPayload, eventId?: string) => {
    const next = clone(state)
    const endAt = payload.open ? undefined : stamp(new Date(new Date(payload.startAt).getTime() + payload.hours * 3_600_000))
    const base: FarmEvent = {
      id: eventId ?? nextId('evt'), turbineId: payload.turbineId, kind: payload.kind, status: payload.open ? 'open' : 'closed',
      startAt: payload.startAt, endAt: payload.kind === 'resume' ? payload.startAt : endAt, title: payload.title, detail: payload.detail,
      energyLoss: payload.energyLoss, manualLoss: payload.manualLoss
    }
    const previousTurbine = eventId ? eventOf(next, eventId)?.turbineId : undefined
    if (eventId) {
      const index = next.events.findIndex(item => item.id === eventId)
      next.events[index] = { ...next.events[index], ...base, en: undefined }
    } else next.events.unshift(base)
    const turbine = turbineOf(next, payload.turbineId)
    if (turbine && payload.kind === 'curtailment' && payload.open) turbine.curtailPercent = payload.curtailPercent
    if (previousTurbine && previousTurbine !== payload.turbineId) syncTurbine(next, previousTurbine)
    syncTurbine(next, payload.turbineId)
    const code = codeOf(next, payload.turbineId)
    log(next, eventId ? (locale === 'TR' ? 'Olay düzenlendi' : 'Event edited') : (locale === 'TR' ? `${c.kind[payload.kind]} olayı açıldı` : `${c.kind[payload.kind]} event opened`),
      `${code} · ${payload.title}${payload.energyLoss ? ` · ${f.mwh(payload.energyLoss)}` : ''}`, payload.turbineId)
    commit(next, `${eventId ? c.toast.eventEdited : c.toast.eventAdded} · ${code} · ${c.status[turbine?.status ?? 'running']}`, true)
  }

  const closeEvent = (eventId: string, note: string, loss: number) => {
    const next = clone(state)
    const event = eventOf(next, eventId)
    if (!event) return
    closeOpenEvent(next, event, note, loss)
    const turbine = turbineOf(next, event.turbineId)
    if (turbine && event.kind === 'curtailment') turbine.curtailPercent = 100
    syncTurbine(next, event.turbineId)
    if (turbine?.status === 'running') addResume(next, event.turbineId, note)
    log(next, locale === 'TR' ? 'Olay kapatıldı' : 'Event closed', `${codeOf(next, event.turbineId)} · ${event.title} · ${note}`, event.turbineId)
    commit(next, c.toast.eventClosed, true)
  }

  const deleteEvent = (eventId: string) => {
    const next = clone(state)
    const event = eventOf(next, eventId)
    if (!event) return
    next.events = next.events.filter(item => item.id !== eventId)
    syncTurbine(next, event.turbineId)
    log(next, locale === 'TR' ? 'Olay silindi' : 'Event deleted', `${codeOf(next, event.turbineId)} · ${event.title}`, event.turbineId)
    commit(next, c.toast.eventDeleted, true)
  }

  const planMaintenance = (payload: PlanPayload) => {
    const next = clone(state)
    const code = nextWorkOrderCode(next)
    const immediate = payload.date <= today
    const order: WorkOrder = { id: nextId('wo'), code, turbineId: payload.turbineId, status: immediate ? 'inProgress' : 'planned', plannedDate: payload.date, team: payload.team, task: payload.task, startedAt: immediate ? stamp() : undefined }
    next.workOrders.unshift(order)
    if (immediate) openMaintenanceEvent(next, order)
    syncTurbine(next, payload.turbineId)
    log(next, locale === 'TR' ? 'Bakım planlandı' : 'Maintenance planned', `${code} · ${codeOf(next, payload.turbineId)} · ${payload.team} · ${f.dayLong(payload.date)}`, payload.turbineId, 'planner')
    commit(next, `${c.toast.planned} · ${code}${immediate ? ` · ${c.status.maintenance}` : ''}`, true)
  }

  const openMaintenanceEvent = (next: YelkovanState, order: WorkOrder) => {
    next.events.unshift({
      id: nextId('evt'), turbineId: order.turbineId, kind: 'maintenance', status: 'open', startAt: stamp(), workOrderId: order.id,
      title: locale === 'TR' ? 'Planlı bakım başladı' : 'Scheduled maintenance started', detail: `${order.code}: ${order.task}`,
      energyLoss: estimateLoss(turbineOf(next, order.turbineId)!, 'maintenance', 1, next.expectedCapacity)
    })
  }

  const startOrder = (orderId: string) => {
    const next = clone(state)
    const order = orderOf(next, orderId)
    if (!order) return
    order.status = 'inProgress'
    order.startedAt = stamp()
    openMaintenanceEvent(next, order)
    syncTurbine(next, order.turbineId)
    log(next, locale === 'TR' ? 'İş emri başlatıldı' : 'Work order started', `${order.code} · ${codeOf(next, order.turbineId)} ${locale === 'TR' ? 'bakıma alındı' : 'taken into maintenance'}.`, order.turbineId, 'planner')
    commit(next, `${c.toast.started} · ${order.code}`, true)
  }

  const completeOrder = (orderId: string, payload: CompletePayload) => {
    const next = clone(state)
    const order = orderOf(next, orderId)
    if (!order) return
    order.status = 'done'
    order.completedAt = stamp()
    order.durationHours = payload.hours
    order.parts = payload.parts || undefined
    order.note = payload.note || undefined
    for (const event of next.events) {
      if (event.status === 'open' && event.kind === 'maintenance' && (event.workOrderId === order.id || event.turbineId === order.turbineId)) closeOpenEvent(next, event, payload.note || order.code)
    }
    syncTurbine(next, order.turbineId)
    if (turbineOf(next, order.turbineId)?.status === 'running') addResume(next, order.turbineId, `${order.code} ${locale === 'TR' ? 'tamamlandı' : 'completed'}${payload.note ? ` · ${payload.note}` : ''}`)
    log(next, locale === 'TR' ? 'İş emri tamamlandı' : 'Work order completed', `${order.code} · ${f.hours(payload.hours)}${payload.parts ? ` · ${payload.parts}` : ''}`, order.turbineId, 'planner')
    commit(next, `${c.toast.completed} · ${order.code}`, true)
  }

  const curtail = (turbineId: string, percent: number, reason: string) => {
    const next = clone(state)
    const turbine = turbineOf(next, turbineId)
    if (!turbine) return
    turbine.curtailPercent = percent
    const existing = next.events.find(item => item.turbineId === turbineId && item.kind === 'curtailment' && item.status === 'open')
    if (existing) existing.detail = `${reason} · ${f.pct(percent, 0)}`
    else next.events.unshift({ id: nextId('evt'), turbineId, kind: 'curtailment', status: 'open', startAt: stamp(), title: locale === 'TR' ? 'Kısıt uygulandı' : 'Curtailment applied', detail: `${reason} · ${f.pct(percent, 0)}`, energyLoss: estimateLoss(turbine, 'curtailment', 1, next.expectedCapacity, percent) })
    syncTurbine(next, turbineId)
    log(next, locale === 'TR' ? 'Kısıt uygulandı' : 'Curtailment applied', `${turbine.code} · ${f.pct(percent, 0)} · ${reason}`, turbineId)
    commit(next, `${c.toast.curtailed} · ${turbine.code} · ${f.pct(percent, 0)}`, true)
  }

  const liftCurtail = (turbineId: string) => {
    const next = clone(state)
    const turbine = turbineOf(next, turbineId)
    if (!turbine) return
    for (const event of next.events) if (event.turbineId === turbineId && event.kind === 'curtailment' && event.status === 'open') closeOpenEvent(next, event, locale === 'TR' ? 'Kısıt kaldırıldı' : 'Curtailment lifted')
    turbine.curtailPercent = 100
    syncTurbine(next, turbineId)
    log(next, locale === 'TR' ? 'Kısıt kaldırıldı' : 'Curtailment lifted', `${turbine.code} · ${c.status[turbine.status]}`, turbineId)
    commit(next, `${c.toast.lifted} · ${turbine.code}`, true)
  }

  const commission = (turbineId: string, reason: string) => {
    const next = clone(state)
    const turbine = turbineOf(next, turbineId)
    if (!turbine) return
    const outside = turbine.gearboxTemp > turbine.thresholds.gearboxTemp || turbine.vibration > turbine.thresholds.vibration
    const note = reason || (locale === 'TR' ? 'Telemetri eşik içinde, devreye alındı.' : 'Telemetry within limits, commissioned.')
    for (const event of next.events) if (event.turbineId === turbineId && event.kind === 'fault' && event.status === 'open') closeOpenEvent(next, event, note)
    syncTurbine(next, turbineId)
    if (turbine.status === 'running') addResume(next, turbineId, note)
    log(next, locale === 'TR' ? 'Arıza kapatıldı, türbin devreye alındı' : 'Fault closed, turbine commissioned',
      `${turbine.code} · ${outside ? (locale === 'TR' ? 'eşik dışı, gerekçeyle: ' : 'outside limits, override: ') : ''}${note}`, turbineId, 'supervisor')
    commit(next, `${c.toast.commissioned} · ${turbine.code}`, true)
  }

  const addNote = (turbineId: string, text: string) => {
    const next = clone(state)
    const turbine = turbineOf(next, turbineId)
    if (!turbine) return
    turbine.notes.unshift({ id: nextId('nt'), at: stamp(), by: OPERATOR, text })
    log(next, locale === 'TR' ? 'Operatör notu eklendi' : 'Operator note added', `${turbine.code} · ${text}`, turbineId)
    commit(next, `${c.toast.noted} · ${turbine.code}`, true)
  }

  const setThresholds = (turbineId: string, gearboxTemp: number, vibration: number) => {
    const next = clone(state)
    const turbine = turbineOf(next, turbineId)
    if (!turbine) return
    const before = turbine.thresholds
    turbine.thresholds = { gearboxTemp, vibration }
    log(next, locale === 'TR' ? 'Telemetri eşiği güncellendi' : 'Telemetry threshold updated', `${turbine.code} · ${c.gearbox} ${before.gearboxTemp} → ${gearboxTemp} °C · ${c.vibration} ${before.vibration} → ${vibration} mm/s`, turbineId, 'planner')
    commit(next, `${c.toast.thresholds} · ${turbine.code}`, true)
  }

  /* ------------------------------------------------------------ yardımcılar */

  const eventText = (event: FarmEvent) => (locale === 'EN' && event.en ? event.en : { title: event.title, detail: event.detail })
  const auditText = (entry: AuditEntry) => (locale === 'EN' && entry.en ? entry.en : { title: entry.title, detail: entry.detail })
  const orderTask = (order: WorkOrder) => (locale === 'EN' && order.taskEn ? order.taskEn : order.task)
  const code = (turbineId: string) => state.turbines.find(item => item.id === turbineId)?.code ?? '—'
  const dueLabel = (date: string) => (date === today ? c.today : date < today ? c.overdue : hoursBetween(`${today}T00:00`, `${date}T00:00`) <= 24 ? c.tomorrow : '')

  const primaryAction = view === 'maintenance'
    ? { label: c.addOrder, onClick: () => setDialog({ type: 'plan' }) }
    : { label: c.addEvent, onClick: () => setDialog({ type: 'event', turbineId: view === 'turbines' ? selected.id : undefined }) }

  /* ------------------------------------------------------------- görünümler */

  const renderAudit = (entries: AuditEntry[], limit?: number) => {
    const shown = limit && !auditAll ? entries.slice(0, limit) : entries
    return (
      <>
        <ol className="yk-audit">
          {shown.map((entry, index) => (
            <li key={entry.id} className="dk-row" style={stagger(index)}>
              <time dateTime={entry.at} title={entry.at.replace('T', ' ')}>{f.when(entry.at)}</time>
              <span className={`yk-actor is-${entry.actor}`}>{c.actor[entry.actor]}</span>
              <div><b>{auditText(entry).title}</b><p>{auditText(entry).detail}</p></div>
              {entry.turbineId && <button type="button" className="yk-chip-btn" onClick={() => navigate(`turbines/${entry.turbineId}`)}>{code(entry.turbineId)} <Icon name="arrow" size={12} /></button>}
            </li>
          ))}
        </ol>
        {!entries.length && <Empty title={c.noAudit} />}
        {limit && entries.length > limit && (
          <button type="button" className="yk-btn tiny yk-more" onClick={() => setAuditAll(value => !value)}>{auditAll ? c.showLess : `${c.showAll} (${entries.length})`}</button>
        )}
      </>
    )
  }

  const renderOverview = () => (
    <>
      <section className="yk-hero dk-rise" style={stagger(0)}>
        <span>{c.farm.toLocaleUpperCase(f.tag)} · {c.live}</span>
        <h1>{c.title}</h1>
        <p>{c.lead}</p>
      </section>

      <section className="yk-kpis">
        <article className="is-primary dk-rise" style={stagger(1)}>
          <span>{c.kpiLive}</span>
          <b className="dk-num">{f.mw(totals.power)}</b>
          <i className="yk-meter"><u style={{ width: `${Math.min(100, (totals.power / state.gridLimit) * 100)}%` }} /></i>
          <small>{c.gridLimit} {f.mw(state.gridLimit)} · {c.meanWind} {f.n(totals.wind)} m/s</small>
        </article>
        <article className="dk-rise" style={stagger(2)}>
          <span>{c.kpiCapacity}</span>
          <b className="dk-num">{f.pct(totals.factor)}</b>
          <i className="yk-meter"><u style={{ width: `${Math.min(100, totals.factor)}%` }} /></i>
          <small>{totals.running} / {live.length} {c.producing}</small>
        </article>
        <article className="is-warn dk-rise" style={stagger(3)}>
          <span>{c.kpiLoss}</span>
          <b className="dk-num">{f.mwh(totals.loss)}</b>
          <i className="yk-meter"><u style={{ width: `${Math.min(100, (totals.loss / totals.produced) * 100)}%` }} /></i>
          <small>{totals.lossEvents} {c.fromEvents} · {f.pct((totals.loss / totals.produced) * 100)} {c.ofDaily}</small>
        </article>
        <article className="dk-rise" style={stagger(4)}>
          <span>{c.kpiAvailability}</span>
          <b className="dk-num">{f.pct(totals.availability)}</b>
          <i className="yk-meter"><u style={{ width: `${Math.min(100, totals.availability)}%` }} /></i>
          <small>{openEvents.length} {c.openEvents} · {c.downtimeNote}</small>
        </article>
      </section>

      <section className="yk-stage dk-rise" style={stagger(5)}>
        <div className="yk-stage-head">
          <div><span>{c.eyeSite}</span><h2>{c.layout}</h2></div>
          <ul className="yk-legend">
            {STATUSES.map(status => <li key={status}><i className={status} />{c.status[status]} <b className="dk-num">{live.filter(item => item.status === status).length}</b></li>)}
          </ul>
        </div>
        <div className="yk-field">
          <WindField speed={totals.wind} paused={reduced} />
          {live.map(item => (
            <button key={item.id} type="button" className={`yk-turbine ${item.status}`} style={{ left: `${item.x}%`, top: `${item.y}%` }}
              onClick={() => navigate(`turbines/${item.id}`)} aria-label={`${item.code} · ${c.status[item.status]}`}>
              <Rotor spinning={item.rotorRpm > 0 && !reduced} rpm={item.rotorRpm} />
              <span className="yk-turbine-tag">
                <b>{item.code}</b>
                <em className="dk-num">{item.power > 0 ? f.mw(item.power) : '—'}</em>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="yk-grid-2">
        <article className="yk-panel dk-rise" style={stagger(6)}>
          <div className="yk-stage-head">
            <div><span>{c.eyeGeneration}</span><h2>{c.output}</h2></div>
            <small>{f.mw(Math.max(...state.output))} {c.peak}</small>
          </div>
          <OutputChart series={state.output} limit={state.gridLimit} limitLabel={`${c.gridLimit} ${f.mw(state.gridLimit)}`} nowLabel={f.mw(totals.power)} nowValue={totals.power} />
        </article>

        <article className="yk-panel dk-rise" style={stagger(7)}>
          <div className="yk-stage-head">
            <div><span>{c.eyeOpen}</span><h2>{c.openRecords}</h2></div>
            <button type="button" className="yk-btn tiny" onClick={() => navigate('events')}>{c.nav.events} <Icon name="arrow" size={12} /></button>
          </div>
          <ul className="yk-open">
            {openEvents.map((event, index) => (
              <li key={event.id} className={`dk-row ${event.kind}`} style={stagger(index)}>
                <KindPill kind={event.kind} label={c.kind[event.kind]} />
                <div>
                  <b>{code(event.turbineId)} · {eventText(event).title}</b>
                  <small>{c.since} {f.when(event.startAt)} · {f.hours(eventHours(event, now))} · {f.mwh(event.energyLoss)}</small>
                </div>
                <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'closeEvent', eventId: event.id })}>{c.close}</button>
              </li>
            ))}
            {!openEvents.length && <Empty title={c.noEventsAtAll} />}
          </ul>
        </article>
      </section>

      <section className="yk-panel dk-rise" style={stagger(8)}>
        <div className="yk-stage-head">
          <div><span>{c.eyeAudit}</span><h2>{c.audit}</h2></div>
          <small>{c.auditLead} · {state.audit.length}</small>
        </div>
        {renderAudit(state.audit, 6)}
      </section>
    </>
  )

  const renderTurbine = (turbine: LiveTurbine) => {
    const gearboxBad = turbine.gearboxTemp > turbine.thresholds.gearboxTemp
    const vibrationBad = turbine.vibration > turbine.thresholds.vibration
    const events = state.events.filter(item => item.turbineId === turbine.id)
    const orders = state.workOrders.filter(item => item.turbineId === turbine.id && item.status !== 'done')
    const loss = turbineLoss(state, turbine.id)
    return (
      <>
        <section className="yk-detail-head dk-rise" style={stagger(0)}>
          <button type="button" className="yk-back" onClick={() => navigate('overview')}>← {c.back}</button>
          <div>
            <span>{c.selected}</span>
            <h1>{turbine.code}</h1>
            <p>{c.farm} · {c.commissioned} {turbine.commissioned} · {c.lossToday} <b className="dk-num">{f.mwh(loss)}</b></p>
          </div>
          <StatusPill status={turbine.status} label={c.status[turbine.status]} />
        </section>

        <section className="yk-actions dk-rise" style={stagger(1)} aria-label={c.eyeActions}>
          <button type="button" className="yk-btn" onClick={() => setDialog({ type: 'plan', turbineId: turbine.id })}><Icon name="wrench" size={15} />{c.planMaintenance}</button>
          {turbine.status === 'curtailed'
            ? <button type="button" className="yk-btn" onClick={() => liftCurtail(turbine.id)}><Icon name="gauge" size={15} />{c.liftCurtail}</button>
            : <button type="button" className="yk-btn" onClick={() => setDialog({ type: 'curtail', turbineId: turbine.id })}><Icon name="gauge" size={15} />{c.applyCurtail}</button>}
          {turbine.status === 'fault' && <button type="button" className="yk-btn primary" onClick={() => setDialog({ type: 'commission', turbineId: turbine.id })}><Icon name="bolt" size={15} />{c.commission}</button>}
          <button type="button" className="yk-btn" onClick={() => setDialog({ type: 'note', turbineId: turbine.id })}><Icon name="note" size={15} />{c.addNote}</button>
          <button type="button" className="yk-btn" onClick={() => setDialog({ type: 'thresholds', turbineId: turbine.id })}><Icon name="sliders" size={15} />{c.editThresholds}</button>
        </section>

        <section className="yk-detail-grid">
          <article className="yk-panel dk-rise" style={stagger(2)}>
            <div className="yk-stage-head"><div><span>{c.eyeCurve}</span><h2>{c.curve}</h2></div><small>{c.operating}: {f.n(turbine.windSpeed)} m/s · {f.mw(turbine.power)}</small></div>
            <PowerCurve wind={turbine.windSpeed} rated={turbine.rated} power={turbine.power} ratedLabel={`${f.mw(turbine.rated)} ${c.rated}`}
              cap={turbine.status === 'curtailed' ? turbine.curtailPercent : undefined} capLabel={`${c.status.curtailed} ${f.pct(turbine.curtailPercent, 0)}`} />
          </article>
          <article className="yk-panel dk-rise" style={stagger(3)}>
            <div className="yk-stage-head"><div><span>{c.eyeTelemetry}</span><h2>{c.telemetry}</h2></div>
              <small className={turbine.alarms ? 'is-alarm' : ''}>{turbine.alarms ? `${turbine.alarms} ${c.alarm}` : c.withinLimits}</small></div>
            <dl className="yk-telemetry">
              <div><dt>{c.rotor}</dt><dd className="dk-num">{f.n(turbine.rotorRpm)}<em>rpm</em></dd></div>
              <div className={gearboxBad ? 'is-alarm' : ''}><dt>{c.gearbox}</dt><dd className="dk-num">{f.n(turbine.gearboxTemp)}<em>°C</em></dd><small>{c.threshold} {f.n(turbine.thresholds.gearboxTemp, 0)} °C</small></div>
              <div className={vibrationBad ? 'is-alarm' : ''}><dt>{c.vibration}</dt><dd className="dk-num">{f.n(turbine.vibration)}<em>mm/s</em></dd><small>{c.threshold} {f.n(turbine.thresholds.vibration, 0)} mm/s</small></div>
              <div><dt>{c.nacelle}</dt><dd className="dk-num">{Math.round(turbine.nacelleDeg)}<em className="is-tight">°</em></dd></div>
              <div><dt>{c.availability}</dt><dd className="dk-num">{f.pct(turbine.availability)}</dd></div>
              <div><dt>{c.power}</dt><dd className="dk-num">{f.n(turbine.power / 1000)}<em>MW</em></dd></div>
            </dl>
          </article>
        </section>

        <section className="yk-detail-grid is-even">
          <article className="yk-panel dk-rise" style={stagger(4)}>
            <div className="yk-stage-head">
              <div><span>{c.eyeNotes}</span><h2>{c.notes}</h2></div>
              <button type="button" className="yk-btn tiny" onClick={() => setDialog({ type: 'note', turbineId: turbine.id })}><Icon name="plus" size={12} />{c.addNote}</button>
            </div>
            {turbine.notes.length ? (
              <ol className="yk-notes">
                {turbine.notes.map((note, index) => (
                  <li key={note.id} className="dk-row" style={stagger(index)}>
                    <header><span className={`yk-actor is-${note.by}`}>{c.actor[note.by]}</span><time dateTime={note.at}>{f.when(note.at)}</time></header>
                    <p>{locale === 'EN' && note.en ? note.en : note.text}</p>
                  </li>
                ))}
              </ol>
            ) : <Empty title={c.noNotes} detail={c.noNotesDetail} />}
          </article>

          <article className="yk-panel dk-rise" style={stagger(5)}>
            <div className="yk-stage-head">
              <div><span>{c.eyeEvents}</span><h2>{c.turbineEvents}</h2></div>
              <button type="button" className="yk-btn tiny" onClick={() => setDialog({ type: 'event', turbineId: turbine.id })}><Icon name="plus" size={12} />{c.f.newEvent}</button>
            </div>
            {events.length ? (
              <ul className="yk-open is-compact">
                {events.slice(0, 6).map((event, index) => (
                  <li key={event.id} className={`dk-row ${event.kind}`} style={stagger(index)}>
                    <KindPill kind={event.kind} label={c.kind[event.kind]} />
                    <div>
                      <b>{eventText(event).title}</b>
                      <small>{f.when(event.startAt)}{event.kind !== 'resume' && <> · {f.hours(eventHours(event, now))} · {f.mwh(event.energyLoss)}</>}{event.status === 'open' && <> · <em>{c.ongoing}</em></>}</small>
                    </div>
                    {event.status === 'open'
                      ? <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'closeEvent', eventId: event.id })}>{c.close}</button>
                      : <button type="button" className="yk-icon-btn" aria-label={c.edit} onClick={() => setDialog({ type: 'event', eventId: event.id })}><Icon name="edit" size={14} /></button>}
                  </li>
                ))}
              </ul>
            ) : <Empty title={c.noTurbineEvents} />}
            {orders.length > 0 && (
              <div className="yk-mini-orders">
                <span>{c.eyeOrders}</span>
                {orders.map(order => (
                  <div key={order.id} className="yk-mini-order">
                    <OrderPill status={order.status} label={c.orderStatus[order.status]} />
                    <b>{order.code}</b>
                    <small>{f.dayLong(order.plannedDate)} · {order.team}</small>
                    {order.status === 'planned'
                      ? <button type="button" className="yk-btn tiny" onClick={() => startOrder(order.id)}><Icon name="play" size={12} />{c.start}</button>
                      : <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'complete', orderId: order.id })}>{c.complete}</button>}
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        <section className="yk-panel dk-rise" style={stagger(6)}>
          <div className="yk-stage-head"><div><span>{c.eyeFleet}</span><h2>{c.nav.turbines}</h2></div><small>{live.length} {c.turbines}</small></div>
          <div className="yk-fleet">
            {live.map((item, index) => (
              <button key={item.id} type="button" className={`yk-fleet-card dk-row ${item.status} ${item.id === turbine.id ? 'is-active' : ''}`} style={stagger(index)} aria-current={item.id === turbine.id ? 'true' : undefined} onClick={() => navigate(`turbines/${item.id}`)}>
                <b>{item.code}</b>
                <em className="dk-num">{item.power > 0 ? f.mw(item.power) : '—'}</em>
                <i className="yk-meter"><u style={{ width: `${(item.power / item.rated) * 100}%` }} /></i>
                <small>{c.status[item.status]}{item.alarms ? ` · ${item.alarms} ⚠` : ''}</small>
              </button>
            ))}
          </div>
        </section>
      </>
    )
  }

  /* ------------------------------------------------------------- olaylar */

  const eventRows = useMemo(() => state.events.map(event => ({ event, hours: eventHours(event, now), code: code(event.turbineId) })), [state.events, now]) // eslint-disable-line react-hooks/exhaustive-deps
  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(f.tag)
    return eventRows.filter(row => {
      if (kindFilter !== 'all' && row.event.kind !== kindFilter) return false
      if (turbineFilter !== 'all' && row.event.turbineId !== turbineFilter) return false
      if (statusFilter !== 'all' && row.event.status !== statusFilter) return false
      if (!needle) return true
      const text = eventText(row.event)
      return `${row.code} ${text.title} ${text.detail} ${c.kind[row.event.kind]}`.toLocaleLowerCase(f.tag).includes(needle)
    })
  }, [eventRows, query, kindFilter, turbineFilter, statusFilter, f.tag, locale]) // eslint-disable-line react-hooks/exhaustive-deps
  const eventSort = useSort(filteredRows, {
    time: row => row.event.startAt,
    kind: row => c.kind[row.event.kind],
    turbine: row => row.code,
    duration: row => row.hours,
    loss: row => row.event.energyLoss,
    status: row => (row.event.status === 'open' ? 1 : 0)
  }, { key: 'time', direction: 'desc' })
  const filtersActive = query || kindFilter !== 'all' || turbineFilter !== 'all' || statusFilter !== 'all'
  const clearFilters = () => { setQuery(''); setKindFilter('all'); setTurbineFilter('all'); setStatusFilter('all') }

  const renderEvents = () => {
    const shownLoss = filteredRows.reduce((sum, row) => sum + row.event.energyLoss, 0)
    const shownOpen = filteredRows.filter(row => row.event.status === 'open').length
    const biggest = filteredRows.reduce<typeof filteredRows[number] | null>((best, row) => (!best || row.event.energyLoss > best.event.energyLoss ? row : best), null)
    return (
      <>
        <section className="yk-hero dk-rise" style={stagger(0)}>
          <span>{c.eyeEvents} · {state.events.length}</span>
          <h1>{c.eventsTitle}</h1>
          <p>{c.eventsLead}</p>
        </section>

        <section className="yk-toolbar dk-rise" style={stagger(1)}>
          <label className="yk-search">
            <Icon name="search" size={15} />
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={c.search} aria-label={c.search} />
          </label>
          <Select label={c.colKind} hideLabel value={kindFilter} onChange={setKindFilter} options={[{ value: 'all', label: c.allKinds }, ...(['fault', 'curtailment', 'maintenance', 'resume'] as EventKind[]).map(kind => ({ value: kind, label: c.kind[kind] }))]} />
          <Select label={c.colTurbine} hideLabel value={turbineFilter} onChange={setTurbineFilter} options={[{ value: 'all', label: c.allTurbines }, ...state.turbines.map(item => ({ value: item.id, label: item.code, hint: c.status[item.status] }))]} />
          <Select label={c.colStatus} hideLabel value={statusFilter} onChange={setStatusFilter} options={[{ value: 'all', label: c.allStatus }, { value: 'open', label: c.open }, { value: 'closed', label: c.closed }]} />
          {filtersActive && <button type="button" className="yk-btn tiny" onClick={clearFilters}><Icon name="close" size={12} />{c.clearFilters}</button>}
          <button type="button" className="yk-btn primary yk-toolbar-add" onClick={() => setDialog({ type: 'event' })}><Icon name="plus" size={14} />{c.f.newEvent}</button>
        </section>

        <section className="yk-summary dk-rise" style={stagger(2)}>
          <div className="is-warn"><span>{c.totalLoss}</span><b className="dk-num">{f.mwh(shownLoss)}</b><small>{filteredRows.length} {c.shownEvents}</small></div>
          <div><span>{c.open}</span><b className="dk-num">{shownOpen}</b><small>{c.openCount}</small></div>
          <div><span>{c.biggest}</span><b className="dk-num">{biggest ? f.mwh(biggest.event.energyLoss) : '—'}</b><small>{biggest ? `${biggest.code} · ${eventText(biggest.event).title}` : '—'}</small></div>
          <div><span>{c.kpiLoss}</span><b className="dk-num">{f.mwh(totals.loss)}</b><small>{f.pct((totals.loss / totals.produced) * 100)} {c.ofDaily}</small></div>
        </section>

        <section className="yk-panel dk-rise" style={stagger(3)}>
          {eventSort.sorted.length ? (
            <div className="yk-table-wrap">
              <table className="yk-table is-events">
                <thead>
                  <tr>
                    <SortHeader sortKey="time" sort={eventSort.sort} onToggle={eventSort.toggle}>{c.colTime}</SortHeader>
                    <SortHeader sortKey="kind" sort={eventSort.sort} onToggle={eventSort.toggle}>{c.colKind}</SortHeader>
                    <SortHeader sortKey="turbine" sort={eventSort.sort} onToggle={eventSort.toggle}>{c.colTurbine}</SortHeader>
                    <th>{c.colEvent}</th>
                    <SortHeader sortKey="duration" sort={eventSort.sort} onToggle={eventSort.toggle} align="right">{c.colDuration}</SortHeader>
                    <SortHeader sortKey="loss" sort={eventSort.sort} onToggle={eventSort.toggle} align="right">{c.colLoss}</SortHeader>
                    <SortHeader sortKey="status" sort={eventSort.sort} onToggle={eventSort.toggle}>{c.colStatus}</SortHeader>
                    <th><span className="yk-sr">{c.openTurbine}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {eventSort.sorted.map((row, index) => {
                    const text = eventText(row.event)
                    return (
                      <tr key={row.event.id} className={`dk-row ${row.event.status === 'open' ? 'is-open' : ''}`} style={stagger(index)}>
                        <td className="yk-mono" title={row.event.startAt.replace('T', ' ')}>{f.when(row.event.startAt)}</td>
                        <td><KindPill kind={row.event.kind} label={c.kind[row.event.kind]} /></td>
                        <td><button type="button" className="yk-chip-btn" onClick={() => navigate(`turbines/${row.event.turbineId}`)}>{row.code} <Icon name="arrow" size={12} /></button></td>
                        <td className="yk-cell-event"><b>{text.title}</b><small>{text.detail}{row.event.closeNote && <> · <em>{row.event.closeNote}</em></>}</small></td>
                        <td className="is-right dk-num" data-label={c.colDuration}>{row.event.kind === 'resume' ? '—' : f.hours(row.hours)}</td>
                        <td className={`is-right dk-num ${row.event.energyLoss ? 'is-loss' : ''}`} data-label={c.colLoss}>{row.event.energyLoss ? f.mwh(row.event.energyLoss) : '—'}</td>
                        <td>{row.event.kind === 'resume' ? <span className="yk-state done">{c.closed}</span> : <span className={`yk-state ${row.event.status}`}>{row.event.status === 'open' ? c.ongoing : c.closed}</span>}</td>
                        <td className="yk-row-actions">
                          {row.event.status === 'open' && <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'closeEvent', eventId: row.event.id })}>{c.close}</button>}
                          <button type="button" className="yk-icon-btn" aria-label={`${c.edit} · ${text.title}`} onClick={() => setDialog({ type: 'event', eventId: row.event.id })}><Icon name="edit" size={14} /></button>
                          <button type="button" className="yk-icon-btn is-danger" aria-label={`${c.delete} · ${text.title}`} onClick={() => deleteEvent(row.event.id)}><Icon name="trash" size={14} /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title={state.events.length ? c.noEvents : c.noEventsAtAll} detail={c.noEventsDetail}
              action={filtersActive
                ? <button type="button" className="yk-btn tiny" onClick={clearFilters}>{c.clearFilters}</button>
                : <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'event' })}>{c.f.newEvent}</button>} />
          )}
        </section>
      </>
    )
  }

  /* ---------------------------------------------------------- iş emirleri */

  const orderRows = useMemo(() => state.workOrders.filter(item => orderFilter === 'all' || item.status === orderFilter).map(order => ({ order, code: code(order.turbineId) })), [state.workOrders, orderFilter]) // eslint-disable-line react-hooks/exhaustive-deps
  const orderSort = useSort(orderRows, {
    code: row => row.order.code,
    turbine: row => row.code,
    date: row => row.order.plannedDate,
    team: row => row.order.team,
    status: row => ({ inProgress: 2, planned: 1, done: 0 })[row.order.status],
    hours: row => row.order.durationHours ?? null
  }, { key: 'status', direction: 'desc' })

  const renderOrders = () => {
    const counts = { planned: state.workOrders.filter(item => item.status === 'planned').length, inProgress: state.workOrders.filter(item => item.status === 'inProgress').length, done: state.workOrders.filter(item => item.status === 'done').length }
    return (
      <>
        <section className="yk-hero dk-rise" style={stagger(0)}>
          <span>{c.eyeOrders} · {state.workOrders.length}</span>
          <h1>{c.ordersTitle}</h1>
          <p>{c.ordersLead}</p>
        </section>

        <section className="yk-toolbar dk-rise" style={stagger(1)}>
          <div className="yk-segment" role="tablist" aria-label={c.colStatus}>
            {(['all', 'planned', 'inProgress', 'done'] as const).map(key => (
              <button key={key} type="button" role="tab" aria-selected={orderFilter === key} className={orderFilter === key ? 'is-active' : ''} onClick={() => setOrderFilter(key)}>
                {key === 'all' ? c.all : c.orderStatus[key]}
                <b className="dk-num">{key === 'all' ? state.workOrders.length : counts[key]}</b>
              </button>
            ))}
          </div>
          <button type="button" className="yk-btn primary yk-toolbar-add" onClick={() => setDialog({ type: 'plan' })}><Icon name="plus" size={14} />{c.planMaintenance}</button>
        </section>

        <section className="yk-panel dk-rise" style={stagger(2)}>
          {orderSort.sorted.length ? (
            <div className="yk-table-wrap">
              <table className="yk-table is-orders">
                <thead>
                  <tr>
                    <SortHeader sortKey="code" sort={orderSort.sort} onToggle={orderSort.toggle}>{c.colCode}</SortHeader>
                    <SortHeader sortKey="turbine" sort={orderSort.sort} onToggle={orderSort.toggle}>{c.colTurbine}</SortHeader>
                    <SortHeader sortKey="date" sort={orderSort.sort} onToggle={orderSort.toggle}>{c.colDate}</SortHeader>
                    <SortHeader sortKey="team" sort={orderSort.sort} onToggle={orderSort.toggle}>{c.colTeam}</SortHeader>
                    <th>{c.colTask}</th>
                    <SortHeader sortKey="hours" sort={orderSort.sort} onToggle={orderSort.toggle} align="right">{c.colHours}</SortHeader>
                    <SortHeader sortKey="status" sort={orderSort.sort} onToggle={orderSort.toggle}>{c.colStatus}</SortHeader>
                    <th><span className="yk-sr">{c.colActions || c.eyeActions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {orderSort.sorted.map((row, index) => {
                    const due = row.order.status === 'planned' ? dueLabel(row.order.plannedDate) : ''
                    return (
                      <tr key={row.order.id} className={`dk-row ${row.order.status === 'inProgress' ? 'is-open' : ''}`} style={stagger(index)}>
                        <td className="yk-mono"><b>{row.order.code}</b></td>
                        <td><button type="button" className="yk-chip-btn" onClick={() => navigate(`turbines/${row.order.turbineId}`)}>{row.code} <Icon name="arrow" size={12} /></button></td>
                        <td className="dk-num" data-label={c.colDate}>{f.dayLong(row.order.plannedDate)}{due && <span className={`yk-due ${due === c.overdue ? 'is-late' : ''}`}>{due}</span>}</td>
                        <td data-label={c.colTeam}>{row.order.team}</td>
                        <td className="yk-cell-event"><b>{orderTask(row.order)}</b>{(row.order.parts || row.order.note) && <small>{[row.order.parts, row.order.note].filter(Boolean).join(' · ')}</small>}</td>
                        <td className="is-right dk-num" data-label={c.colHours}>{row.order.durationHours ? f.hours(row.order.durationHours) : row.order.startedAt ? f.hours(hoursBetween(row.order.startedAt, now)) : '—'}</td>
                        <td><OrderPill status={row.order.status} label={c.orderStatus[row.order.status]} /></td>
                        <td className="yk-row-actions">
                          {row.order.status === 'planned' && <button type="button" className="yk-btn tiny" onClick={() => startOrder(row.order.id)}><Icon name="play" size={12} />{c.start}</button>}
                          {row.order.status === 'inProgress' && <button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'complete', orderId: row.order.id })}>{c.complete}</button>}
                          {row.order.status === 'done' && <span className="yk-done-at dk-num">{row.order.completedAt ? f.when(row.order.completedAt) : ''}</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title={c.noOrders} detail={c.noOrdersDetail} action={<button type="button" className="yk-btn tiny primary" onClick={() => setDialog({ type: 'plan' })}>{c.planMaintenance}</button>} />
          )}
        </section>
      </>
    )
  }

  /* ------------------------------------------------------------ diyaloglar */

  const renderDialog = () => {
    if (!dialog) return null
    const close = () => setDialog(null)
    switch (dialog.type) {
      case 'event': {
        const initial = dialog.eventId ? eventOf(state, dialog.eventId) : undefined
        return <EventForm locale={locale} c={c} f={f} turbines={state.turbines} capacity={state.expectedCapacity} initial={initial} defaultTurbineId={dialog.turbineId} onClose={close} onSave={payload => saveEvent(payload, dialog.eventId)} />
      }
      case 'closeEvent': {
        const event = eventOf(state, dialog.eventId)
        const turbine = event && turbineOf(state, event.turbineId)
        return event && turbine ? <CloseEventForm c={c} f={f} event={event} turbine={turbine} capacity={state.expectedCapacity} onClose={close} onSave={(note, loss) => closeEvent(event.id, note, loss)} /> : null
      }
      case 'plan':
        return <PlanForm c={c} f={f} turbines={state.turbines} defaultTurbineId={dialog.turbineId} today={today} onClose={close} onSave={planMaintenance} />
      case 'curtail': {
        const turbine = turbineOf(state, dialog.turbineId)
        return turbine ? <CurtailForm c={c} f={f} turbine={turbine} onClose={close} onSave={(percent, reason) => curtail(turbine.id, percent, reason)} /> : null
      }
      case 'commission': {
        const turbine = turbineOf(state, dialog.turbineId)
        return turbine ? <CommissionForm c={c} f={f} turbine={turbine} onClose={close} onSave={reason => commission(turbine.id, reason)} /> : null
      }
      case 'note': {
        const turbine = turbineOf(state, dialog.turbineId)
        return turbine ? <NoteForm c={c} turbine={turbine} onClose={close} onSave={text => addNote(turbine.id, text)} /> : null
      }
      case 'thresholds': {
        const turbine = turbineOf(state, dialog.turbineId)
        return turbine ? <ThresholdForm c={c} f={f} turbine={turbine} onClose={close} onSave={(gearbox, vibration) => setThresholds(turbine.id, gearbox, vibration)} /> : null
      }
      case 'complete': {
        const order = orderOf(state, dialog.orderId)
        const turbine = order && turbineOf(state, order.turbineId)
        return order && turbine ? <CompleteOrderForm c={c} f={f} order={order} turbine={turbine} onClose={close} onSave={payload => completeOrder(order.id, payload)} /> : null
      }
    }
  }

  const content = view === 'overview' ? renderOverview() : view === 'turbines' ? renderTurbine(selected) : view === 'events' ? renderEvents() : renderOrders()

  return (
    <div className="yk-app dk">
      <header className="yk-header">
        <button type="button" className="yk-brand" onClick={() => navigate('overview')}>
          <i aria-hidden="true"><Rotor spinning={false} /></i>
          <span><b>{c.brand}</b><small>{c.tagline}</small></span>
        </button>
        <nav aria-label={c.navLabel}>
          {NAV.map(key => (
            <button key={key} type="button" className={view === key ? 'active' : ''} onClick={() => navigate(key === 'turbines' ? `turbines/${selected.id}` : key)}>
              <span className="yk-nav-long">{c.nav[key]}</span><span className="yk-nav-short">{c.navShort[key]}</span>
              {key === 'events' && openEvents.length > 0 && <i className="yk-badge">{openEvents.length}</i>}
              {key === 'maintenance' && state.workOrders.some(item => item.status === 'inProgress') && <i className="yk-badge is-soft">{state.workOrders.filter(item => item.status !== 'done').length}</i>}
            </button>
          ))}
        </nav>
        <div className="yk-tools">
          <button type="button" className="yk-btn primary yk-add" onClick={primaryAction.onClick}>{primaryAction.label}</button>
          <button type="button" className="yk-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')} aria-label={locale === 'TR' ? 'Switch to English' : 'Türkçeye geç'}>
            <b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span>
          </button>
          <button type="button" className="yk-btn tiny yk-reset" onClick={() => { setState(resetYelkovanState()); setNotice({ text: c.toast.reset }) }} aria-label={c.reset} title={c.reset}>
            <Icon name="reset" size={14} /><span>{c.reset}</span>
          </button>
        </div>
      </header>

      <main className="yk-main" key={view + (route[1] || '')}>
        <div className="dk-swap">{content}</div>
      </main>

      {notice && (
        <div className="yk-notice dk-rise" role="status">
          <Icon name="check" size={15} />
          <span>{notice.text}</span>
          {notice.undo && <button type="button" className="yk-undo" onClick={undo}>{c.toast.undo}</button>}
        </div>
      )}

      {renderDialog()}
    </div>
  )
}
