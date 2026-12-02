import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { Empty, Select, TextField } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { loadDebiState, nowStamp, resetDebiState, saveDebiState, todayISO, uid } from './store'
import {
  crewOf, daysAgo, districts, isActive, latestReading, leakOf, leaksOnPipe, networkTotals, nextRepairNumber, nodeOf,
  pipeOf, pipeVisual, repairOf, zonePressure, zoneReadings, zonesDownstream
} from './metrics'
import { text, type Copy } from './text'
import { DecimalField, Modal, Sparkline, StampField, TextArea } from './ui'
import type { AuditEntry, AuditKind, Bilingual, DebiState, Leak, LeakSource, LeakStatus, Locale, NetNode, Repair, Severity } from './types'

type View = 'network' | 'zones' | 'leaks' | 'repairs'
const NAV: View[] = ['network', 'zones', 'leaks', 'repairs']

type ModalState =
  | { kind: 'leak'; leakId?: string; pipeId?: string }
  | { kind: 'assign'; leakId?: string }
  | { kind: 'close'; leakId: string }
  | { kind: 'reading'; zoneId?: string }
  | { kind: 'settings'; zoneId: string }
  | { kind: 'remove'; leakId: string }

const SEVERITIES: Severity[] = ['watch', 'high', 'critical']
const STATUSES: LeakStatus[] = ['open', 'isolated', 'repairing', 'repaired']
const SOURCES: LeakSource[] = ['nightFlow', 'field', 'pressure', 'complaint']
const SEV_RANK: Record<Severity, number> = { watch: 0, high: 1, critical: 2 }
const STATUS_RANK: Record<LeakStatus, number> = { open: 0, isolated: 1, repairing: 2, repaired: 3 }
const REPAIR_RANK: Record<Repair['status'], number> = { onsite: 0, planned: 1, done: 2 }

const OPERATOR: Bilingual = { TR: 'Operatör', EN: 'Operator' }
const SUPERVISOR: Bilingual = { TR: 'Vardiya amiri', EN: 'Shift supervisor' }
const FIELD: Bilingual = { TR: 'Saha ekibi', EN: 'Field crew' }

const bi = (TR: string, EN: string): Bilingual => ({ TR, EN })
const stagger = (index: number) => ({ ['--i' as string]: index }) as React.CSSProperties
const pipeName = (id: string) => id.toLocaleUpperCase('en-US')

/* Dar ekranda şema dikey okunur: depo üstte, mahalleler altta. */
function useNarrow(query = '(max-width: 760px)') {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const listener = () => setNarrow(media.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [query])
  return narrow
}

const icons = {
  plus: <path d="M12 5v14M5 12h14" />,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  map: <><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  edit: <><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z" /><path d="m13.5 6.5 3 3" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  valve: <><circle cx="12" cy="12" r="4" /><path d="M2 12h6M16 12h6M12 2v6M12 16v6" /></>,
  leak: <path d="M12 3c4 5.2 6 8.4 6 11a6 6 0 0 1-12 0c0-2.6 2-5.8 6-11Z" />,
  repair: <path d="m14.7 6.3 3 3L7 20H4v-3zM15 3l6 6" />,
  reading: <><path d="M4 19h16" /><path d="m5 15 4-5 4 3 6-8" /></>,
  zone: <><circle cx="12" cy="10" r="3" /><path d="M12 21s-7-6.3-7-11a7 7 0 0 1 14 0c0 4.7-7 11-7 11z" /></>,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />
} as const

const Icon = ({ name, size = 16 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

const Drop = () => (
  <svg viewBox="0 0 24 24" className="db-drop" aria-hidden="true">
    <path d="M12 3c4 5.2 6 8.4 6 11a6 6 0 0 1-12 0c0-2.6 2-5.8 6-11Z" />
  </svg>
)

/* ===================================================================== */

export function DebiApp({ initialPath = 'network' }: { initialPath?: string }) {
  const [locale, setLocale] = usePref<Locale>('debi.locale', 'TR')
  const [state, setState] = useState<DebiState>(() => loadDebiState())
  const [path, setPath] = useState(initialPath || 'network')
  const [activePipe, setActivePipe] = useState('p-06')
  const [notice, setNotice] = useState<{ text: string; undo?: DebiState; tone?: 'ok' | 'warn' } | null>(null)
  const [modal, setModal] = useState<ModalState | null>(null)
  const [showAllAudit, setShowAllAudit] = useState(false)
  const portrait = useNarrow()

  const c = text[locale]
  const t = useCallback((value: Bilingual) => value[locale], [locale])
  const tag = locale === 'TR' ? 'tr-TR' : 'en-GB'
  const view = (NAV.find(key => path.startsWith(key)) || 'network') as View

  /* ---------------------------------------------------------- biçimler */
  const n = (value: number, digits = 0) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const pct = (value: number, digits = 1) => (locale === 'TR' ? `%${n(value, digits)}` : `${n(value, digits)}%`)
  const clock = (stamp: string) => new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(new Date(stamp))
  const dayLabel = (stamp: string) => {
    const days = daysAgo(stamp)
    if (days === 0) return c.today
    if (days === 1) return c.yesterday
    if (days === -1) return c.tomorrow
    return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }).format(new Date(stamp))
  }
  const when = (stamp: string) => `${dayLabel(stamp)} ${clock(stamp)}`
  const dateOnly = (iso: string) => dayLabel(`${iso}T12:00`)
  const fullDate = (iso: string) => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00`))

  const sevLabel = (severity: Severity) => c[severity]
  const statusLabel = (status: LeakStatus) => c[status]
  const sourceLabel = (source: LeakSource) =>
    source === 'nightFlow' ? c.srcNightFlow : source === 'field' ? c.srcField : source === 'pressure' ? c.srcPressure : c.srcComplaint
  const pipeTitle = (pipeId: string) => `${pipeName(pipeId)} · ${t(nodeOf(state, pipeOf(state, pipeId).to).label)}`

  /* ---------------------------------------------------------- türetilmiş */
  const totals = useMemo(() => networkTotals(state), [state])
  const reachable = totals.reachable
  const zones = districts(state)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3400)
    return () => window.clearTimeout(timer)
  }, [notice])

  const go = (next: View) => {
    setPath(next)
    history.pushState({ demo: 'debi' }, '', `#/demo/debi/${next}`)
    requestAnimationFrame(() => window.scrollTo({ top: 0 }))
  }
  const openPipe = (pipeId: string) => { setActivePipe(pipeId); go('network') }

  /* ---------------------------------------------------------- store */
  const clone = (value: DebiState): DebiState => JSON.parse(JSON.stringify(value))

  const commit = (next: DebiState, message?: string, undoable = false, tone: 'ok' | 'warn' = 'ok') => {
    const previous = undoable ? state : undefined
    next.lastUpdated = nowStamp()
    setState(next)
    saveDebiState(next)
    if (message) setNotice({ text: message, undo: previous, tone })
  }

  const undo = () => {
    if (!notice?.undo) return
    const previous = notice.undo
    setState(previous)
    saveDebiState(previous)
    setNotice({ text: c.reverted })
  }

  const log = (next: DebiState, entry: Omit<AuditEntry, 'id' | 'at'> & { at?: string }) => {
    next.audit.unshift({ id: uid('au'), at: entry.at || nowStamp(), ...entry })
  }

  const zoneNames = (list: NetNode[]) => list.map(zone => t(zone.label)).join(' · ')
  const zoneNamesBi = (list: NetNode[]): Bilingual => bi(list.map(zone => zone.label.TR).join(' · '), list.map(zone => zone.label.EN).join(' · '))

  /** Vana kapat: aşağı akış kesilir, hattaki açık kayıtlar izole olur */
  const closeValveIn = (next: DebiState, pipeId: string, actor = OPERATOR) => {
    if (next.closedValves.includes(pipeId)) return
    next.closedValves.push(pipeId)
    const affected = zonesDownstream(next, pipeId)
    const households = affected.reduce((sum, zone) => sum + (zone.households || 0), 0)
    const names = zoneNamesBi(affected)
    log(next, {
      actor, kind: 'valve', pipeId, title: bi('Vana kapatıldı', 'Valve closed'),
      detail: bi(`${pipeName(pipeId)} · ${names.TR} beslemesi kesildi (${households.toLocaleString('tr-TR')} abone)`, `${pipeName(pipeId)} · ${names.EN} supply cut (${households.toLocaleString('en-GB')} households)`)
    })
    for (const leak of next.leaks) {
      if (leak.pipeId === pipeId && leak.status === 'open') {
        leak.status = 'isolated'
        leak.isolatedAt = nowStamp()
        log(next, { actor, kind: 'leak', pipeId, leakId: leak.id, title: bi('Kayıt izole edildi', 'Record isolated'), detail: bi(`${leak.title.TR} · vana kapalı`, `${leak.title.EN} · valve closed`) })
      }
    }
    return affected
  }

  /** Vana aç: bölge beslenir; onarımı olmayan izole kayıtlar açığa döner */
  const openValveIn = (next: DebiState, pipeId: string, actor = OPERATOR) => {
    if (!next.closedValves.includes(pipeId)) return
    next.closedValves = next.closedValves.filter(id => id !== pipeId)
    const fed = zonesDownstream(next, pipeId)
    const names = zoneNamesBi(fed)
    log(next, {
      actor, kind: 'valve', pipeId, title: bi('Vana açıldı', 'Valve opened'),
      detail: bi(`${pipeName(pipeId)} · ${names.TR} yeniden beslendi`, `${pipeName(pipeId)} · ${names.EN} supply restored`)
    })
    for (const leak of next.leaks) {
      if (leak.pipeId === pipeId && leak.status === 'isolated' && !leak.repairId) {
        leak.status = 'open'
        log(next, { actor, kind: 'leak', pipeId, leakId: leak.id, title: bi('Kayıt yeniden açık', 'Record open again'), detail: bi(`${leak.title.TR} · vana açıldı`, `${leak.title.EN} · valve opened`) })
      }
    }
    return fed
  }

  /* ---------------------------------------------------------- eylemler */

  const toggleValve = (pipeId: string) => {
    const next = clone(state)
    if (next.closedValves.includes(pipeId)) {
      const fed = openValveIn(next, pipeId)!
      commit(next, `${c.nValveOpened}: ${pipeName(pipeId)} · ${zoneNames(fed)} ${c.fedAgain}.`, true)
    } else {
      const affected = closeValveIn(next, pipeId)!
      commit(next, `${c.nValveClosed}: ${pipeName(pipeId)} · ${zoneNames(affected)} ${c.cutWarning}.`, true, 'warn')
    }
  }

  type LeakDraft = { pipeId: string; severity: Severity; source: LeakSource; title: string; note: string; nightFlow: number; lossPerDay: number }

  const createLeak = (draft: LeakDraft) => {
    const next = clone(state)
    const leak: Leak = {
      id: uid('lk'), pipeId: draft.pipeId, reportedAt: nowStamp(), severity: draft.severity, status: 'open', source: draft.source,
      title: bi(draft.title, draft.title), note: bi(draft.note, draft.note), nightFlow: draft.nightFlow, lossPerDay: draft.lossPerDay
    }
    // Vanası kapalı hatta açılan kayıt zaten izoledir
    if (next.closedValves.includes(leak.pipeId)) { leak.status = 'isolated'; leak.isolatedAt = leak.reportedAt }
    next.leaks.unshift(leak)
    log(next, {
      actor: OPERATOR, kind: 'leak', pipeId: leak.pipeId, leakId: leak.id, title: bi('Kayıp kaydı açıldı', 'Loss record opened'),
      detail: bi(`${pipeName(leak.pipeId)} · ${text.TR[leak.severity].toLocaleLowerCase('tr-TR')} · ${leak.lossPerDay.toLocaleString('tr-TR')} m³/gün`, `${pipeName(leak.pipeId)} · ${text.EN[leak.severity].toLowerCase()} · ${leak.lossPerDay.toLocaleString('en-GB')} m³/day`)
    })
    commit(next, c.nLeakCreated, true)
    setActivePipe(leak.pipeId)
    setModal(null)
  }

  const updateLeak = (leakId: string, draft: LeakDraft) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    Object.assign(leak, { pipeId: draft.pipeId, severity: draft.severity, source: draft.source, nightFlow: draft.nightFlow, lossPerDay: draft.lossPerDay })
    leak.title = bi(draft.title, draft.title)
    leak.note = bi(draft.note, draft.note)
    log(next, { actor: OPERATOR, kind: 'leak', pipeId: leak.pipeId, leakId, title: bi('Kayıt düzenlendi', 'Record edited'), detail: bi(`${pipeName(leak.pipeId)} · ${draft.title}`, `${pipeName(leak.pipeId)} · ${draft.title}`) })
    commit(next, c.nLeakUpdated, true)
    setModal(null)
  }

  const removeLeak = (leakId: string) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    next.leaks = next.leaks.filter(item => item.id !== leakId)
    next.repairs = next.repairs.filter(item => item.leakId !== leakId)
    log(next, { actor: SUPERVISOR, kind: 'leak', pipeId: leak.pipeId, leakId, title: bi('Kayıt silindi', 'Record deleted'), detail: bi(`${pipeName(leak.pipeId)} · ${leak.title.TR}`, `${pipeName(leak.pipeId)} · ${leak.title.EN}`) })
    commit(next, c.nLeakRemoved, true)
    setModal(null)
  }

  const isolateLeak = (leakId: string) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    const pipe = pipeOf(next, leak.pipeId)
    if (pipe.valve && !next.closedValves.includes(pipe.id)) {
      const affected = closeValveIn(next, pipe.id)!
      commit(next, `${c.nIsolated} ${pipeName(pipe.id)} · ${zoneNames(affected)} ${c.cutWarning}.`, true, 'warn')
      return
    }
    leak.status = 'isolated'
    leak.isolatedAt = nowStamp()
    log(next, { actor: OPERATOR, kind: 'leak', pipeId: leak.pipeId, leakId, title: bi('Kayıt izole edildi', 'Record isolated'), detail: bi(leak.title.TR, leak.title.EN) })
    commit(next, c.nIsolated, true)
  }

  const assignCrew = (leakId: string, crewId: string, plannedDate: string) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    const pipe = pipeOf(next, leak.pipeId)
    let warn = ''
    if (leak.status === 'open' && pipe.valve && !next.closedValves.includes(pipe.id)) {
      const affected = closeValveIn(next, pipe.id, SUPERVISOR)!
      warn = ` ${pipeName(pipe.id)} · ${zoneNames(affected)} ${c.cutWarning}.`
    }
    const repair: Repair = { id: uid('rp'), number: nextRepairNumber(next), leakId, pipeId: leak.pipeId, crewId, plannedDate, status: 'planned', createdAt: nowStamp() }
    next.repairs.unshift(repair)
    leak.status = 'repairing'
    leak.repairId = repair.id
    const crew = crewOf(next, crewId)!
    log(next, { actor: SUPERVISOR, kind: 'repair', pipeId: leak.pipeId, leakId, title: bi('Ekip atandı', 'Crew assigned'), detail: bi(`${repair.number} · ${crew.name.TR} · ${plannedDate}`, `${repair.number} · ${crew.name.EN} · ${plannedDate}`) })
    commit(next, `${c.nAssigned} ${repair.number}.${warn}`, true, warn ? 'warn' : 'ok')
    setModal(null)
  }

  const markOnsite = (repairId: string) => {
    const next = clone(state)
    const repair = repairOf(next, repairId)!
    repair.status = 'onsite'
    repair.onsiteAt = nowStamp()
    const crew = crewOf(next, repair.crewId)!
    log(next, { actor: FIELD, kind: 'repair', pipeId: repair.pipeId, leakId: repair.leakId, title: bi('Ekip sahaya ulaştı', 'Crew arrived on site'), detail: bi(`${repair.number} · ${crew.name.TR}`, `${repair.number} · ${crew.name.EN}`) })
    commit(next, c.nOnsite, true)
  }

  const closeRepair = (leakId: string, actualLoss: number, note: string) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    const stamp = nowStamp()
    leak.status = 'repaired'
    leak.repairedAt = stamp
    leak.actualLoss = actualLoss
    leak.repairNote = note
    const repair = leak.repairId ? repairOf(next, leak.repairId) : undefined
    if (repair) { repair.status = 'done'; repair.doneAt = stamp }
    log(next, {
      actor: FIELD, kind: 'repair', pipeId: leak.pipeId, leakId, title: bi('Onarım tamamlandı', 'Repair completed'),
      detail: bi(`${repair?.number ?? pipeName(leak.pipeId)} · gerçek kayıp ${actualLoss.toLocaleString('tr-TR')} m³/gün${note ? ` · ${note}` : ''}`, `${repair?.number ?? pipeName(leak.pipeId)} · actual loss ${actualLoss.toLocaleString('en-GB')} m³/day${note ? ` · ${note}` : ''}`)
    })
    // Hatta başka aktif kayıt kalmadıysa vana açılır, bölge beslenir
    const stillActive = next.leaks.some(item => item.pipeId === leak.pipeId && item.id !== leakId && isActive(item))
    let fedText = ''
    if (!stillActive && next.closedValves.includes(leak.pipeId)) {
      const fed = openValveIn(next, leak.pipeId, FIELD)!
      fedText = ` ${zoneNames(fed)} ${c.fedAgain}.`
    }
    commit(next, `${c.nClosed}${fedText}`, true)
    setModal(null)
  }

  const reopenLeak = (leakId: string) => {
    const next = clone(state)
    const leak = leakOf(next, leakId)!
    leak.status = next.closedValves.includes(leak.pipeId) ? 'isolated' : 'open'
    leak.repairId = undefined
    log(next, { actor: OPERATOR, kind: 'leak', pipeId: leak.pipeId, leakId, title: bi('Kayıt yeniden açıldı', 'Record reopened'), detail: bi(leak.title.TR, leak.title.EN) })
    commit(next, c.nReopened, true)
  }

  const addReading = (zoneId: string, pressure: number, nightFlow: number, at: string) => {
    const next = clone(state)
    const zone = nodeOf(next, zoneId)
    next.readings.push({ id: uid('rd'), zoneId, at, pressure, nightFlow })
    const low = zone.minPressure !== undefined && pressure < zone.minPressure
    log(next, {
      actor: OPERATOR, kind: 'reading', title: bi('Ölçüm girildi', 'Reading entered'), at,
      detail: bi(`${zone.label.TR} · ${pressure.toLocaleString('tr-TR', { minimumFractionDigits: 1 })} bar · ${nightFlow.toLocaleString('tr-TR')} m³/sa${low ? ' · eşiğin altında' : ''}`, `${zone.label.EN} · ${pressure.toLocaleString('en-GB', { minimumFractionDigits: 1 })} bar · ${nightFlow.toLocaleString('en-GB')} m³/h${low ? ' · below threshold' : ''}`)
    })
    commit(next, low ? `${c.nReading} ${t(zone.label)}: ${c.lowPressure.toLocaleLowerCase(tag)} (${n(pressure, 1)} ${c.bar}).` : c.nReading, true, low ? 'warn' : 'ok')
    setModal(null)
  }

  const saveZoneSettings = (zoneId: string, targetPressure: number, minPressure: number, households: number) => {
    const next = clone(state)
    const zone = nodeOf(next, zoneId)
    zone.targetPressure = targetPressure
    zone.minPressure = minPressure
    zone.households = households
    log(next, {
      actor: SUPERVISOR, kind: 'zone', title: bi('Bölge ayarları güncellendi', 'Zone settings updated'),
      detail: bi(`${zone.label.TR} · hedef ${targetPressure.toLocaleString('tr-TR', { minimumFractionDigits: 1 })} bar · eşik ${minPressure.toLocaleString('tr-TR', { minimumFractionDigits: 1 })} bar · ${households.toLocaleString('tr-TR')} abone`, `${zone.label.EN} · target ${targetPressure.toLocaleString('en-GB', { minimumFractionDigits: 1 })} bar · threshold ${minPressure.toLocaleString('en-GB', { minimumFractionDigits: 1 })} bar · ${households.toLocaleString('en-GB')} households`)
    })
    commit(next, c.nSettings, true)
    setModal(null)
  }

  /** Satırdaki birincil geçiş düğmesi */
  const transitionFor = (leak: Leak): { label: string; run: () => void; tone: 'primary' | 'quiet' } => {
    switch (leak.status) {
      case 'open': return { label: c.isolate, run: () => isolateLeak(leak.id), tone: 'primary' }
      case 'isolated': return { label: c.assignCrew, run: () => setModal({ kind: 'assign', leakId: leak.id }), tone: 'primary' }
      case 'repairing': return { label: c.closeRepaired, run: () => setModal({ kind: 'close', leakId: leak.id }), tone: 'primary' }
      default: return { label: c.reopen, run: () => reopenLeak(leak.id), tone: 'quiet' }
    }
  }

  /* ================================================================ şebeke */

  const box = portrait ? { w: 360, h: 536 } : { w: 1000, h: 340 }
  const pos = (node: NetNode) =>
    portrait
      ? { x: 20 + node.y * 3.4 + (node.kind === 'junction' ? (node.y < 30 ? -18 : 18) : 0), y: 40 + node.x * 5 }
      : { x: node.x * 10, y: node.y * 3.4 }

  const renderNetwork = () => {
    const pipe = pipeOf(state, activePipe)
    const pipeClosed = state.closedValves.includes(pipe.id)
    const downstream = zonesDownstream(state, pipe.id)
    const pipeLeaks = leaksOnPipe(state, pipe.id)
    const auditRows = showAllAudit ? state.audit : state.audit.slice(0, 8)
    return (
      <>
        <section className="db-hero" style={stagger(0)}>
          <div>
            <span>{t(state.networkName).toLocaleUpperCase(tag)}</span>
            <h1>{c.netTitle}</h1>
            <p>{c.netLead}</p>
          </div>
        </section>

        <section className="db-kpis" style={stagger(1)} aria-label={c.network}>
          <article><span>{c.supplied}</span><b>{n(totals.supplied)}</b><small>{c.perDay}</small></article>
          <article><span>{c.billed}</span><b>{n(totals.billed)}</b><small>{c.perDay}</small></article>
          <article className="is-loss"><span>{c.loss}</span><b>{n(totals.loss)}</b><small>{c.perDay}</small></article>
          <article className="is-loss">
            <span>{c.lossRate}</span><b>{pct(totals.rate)}</b>
            <i className="db-meter"><u style={{ width: `${Math.min(100, totals.rate * 2)}%` }} /></i>
          </article>
          <article className={totals.openCount ? 'is-warn' : ''}><span>{c.openLeaks}</span><b>{n(totals.openCount)}</b><small>{n(totals.activeEstimate)} {c.perDay}</small></article>
          <article className={totals.isolatedCount ? 'is-muted' : ''}><span>{c.isolatedPipes}</span><b>{n(totals.isolatedCount)}</b><small>{totals.cut.length ? `${zoneNames(totals.cut)} — ${c.noFlow}` : '—'}</small></article>
        </section>

        <section className="db-net" style={stagger(2)}>
          <div className="db-stage">
            <div className="db-stage-head">
              <div><span>{c.stageEyebrow}</span><h2>{c.layout}</h2></div>
              <ul className="db-legend">
                <li><i className="normal" />{c.legendNormal}</li>
                <li><i className="leak" />{c.legendLeak}</li>
                <li><i className="closed" />{c.legendClosed}</li>
              </ul>
            </div>
            <div className={`db-schema ${portrait ? 'is-portrait' : ''}`}>
              <svg viewBox={`0 0 ${box.w} ${box.h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={c.layout}>
                {state.pipes.map(item => {
                  const a = pos(nodeOf(state, item.from))
                  const b = pos(nodeOf(state, item.to))
                  const cls = pipeVisual(state, item.id, reachable)
                  const weight = 2.4 + (item.diameter / 600) * 4.6
                  return (
                    <g
                      key={item.id}
                      className={`db-pipe ${cls} ${item.id === activePipe ? 'is-active' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${c.pipeAria}: ${pipeName(item.id)}`}
                      aria-pressed={item.id === activePipe}
                      onClick={() => setActivePipe(item.id)}
                      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActivePipe(item.id) } }}
                    >
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="db-pipe-hit" />
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="db-pipe-body" style={{ strokeWidth: weight }} />
                      {cls !== 'closed' && cls !== 'dead' && (
                        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="db-pipe-flow" style={{ strokeWidth: weight * 0.5 }} />
                      )}
                      {item.valve && (() => {
                        const mx = (a.x + b.x) / 2
                        const my = (a.y + b.y) / 2
                        return <circle cx={mx} cy={my} r={4.2} className={`db-valve-dot ${state.closedValves.includes(item.id) ? 'is-closed' : ''}`} />
                      })()}
                    </g>
                  )
                })}
                {state.nodes.map(node => {
                  const p = pos(node)
                  const district = node.kind === 'district'
                  const labelY = portrait && district ? p.y + 26 : p.y - 16
                  const pressure = district ? zonePressure(state, node, reachable) : node.pressure
                  const low = district && node.minPressure !== undefined && pressure > 0 && pressure < node.minPressure
                  return (
                    <g key={node.id} className={`db-node ${node.kind} ${reachable.has(node.id) ? '' : 'is-cut'} ${low ? 'is-low' : ''}`}>
                      <circle cx={p.x} cy={p.y} r={district ? 10 : 7.5} className="db-node-dot" />
                      <text x={p.x} y={labelY} className="db-node-label">{t(node.label)}</text>
                      {district && (
                        <text x={p.x} y={portrait ? p.y + 42 : p.y + 23} className="db-node-sub">{n(pressure, 1)} bar</text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          <aside className="db-inspector" aria-label={c.inspectorEyebrow}>
            <div className="db-inspector-head">
              <span>{c.inspectorEyebrow}</span>
              <h3>{pipeName(pipe.id)} · {t(nodeOf(state, pipe.from).label)} → {t(nodeOf(state, pipe.to).label)}</h3>
              <small>{t(pipe.material)} · {pipe.diameter} mm · {c.laid.toLocaleLowerCase(tag)} {pipe.laidYear}</small>
            </div>
            <dl className="db-facts">
              <div><dt>{c.flow}</dt><dd>{pipeClosed || !reachable.has(pipe.to) ? '0' : n(pipe.flow)}<em>{c.perHour}</em></dd></div>
              <div><dt>{c.pressure}</dt><dd>{n(pipeClosed || !reachable.has(pipe.to) ? 0 : nodeOf(state, pipe.to).kind === 'district' ? zonePressure(state, nodeOf(state, pipe.to), reachable) : nodeOf(state, pipe.to).pressure, 1)}<em>{c.bar}</em></dd></div>
              <div><dt>{c.diameter}</dt><dd>{pipe.diameter}<em>mm</em></dd></div>
              <div><dt>{c.demand}</dt><dd>{n(downstream.reduce((sum, zone) => sum + zone.demand, 0))}<em>m³</em></dd></div>
            </dl>
            {pipe.valve ? (
              <button className={`db-valve ${pipeClosed ? 'is-closed' : ''}`} aria-pressed={pipeClosed} onClick={() => toggleValve(pipe.id)}>
                <Icon name="valve" />{pipeClosed ? c.openValve : c.closeValve}
              </button>
            ) : <p className="db-hint">{c.noValve}</p>}
            {pipeClosed ? (
              <p className="db-cut"><b>{c.affected}</b>{zoneNames(downstream)} — {c.noFlow} · {n(downstream.reduce((sum, zone) => sum + (zone.households || 0), 0))} {c.households}</p>
            ) : pipe.valve && <p className="db-hint">{c.valveHint}</p>}

            <div className="db-inspector-leaks">
              <h4>{c.leaksOnPipe} <small>{pipeLeaks.length}</small></h4>
              {pipeLeaks.length ? (
                <ul>
                  {pipeLeaks.slice(0, 4).map(leak => {
                    const action = transitionFor(leak)
                    return (
                      <li key={leak.id}>
                        <span className={`db-chip ${leak.severity}`}>{sevLabel(leak.severity)}</span>
                        <div><b>{t(leak.title)}</b><small>{when(leak.reportedAt)} · {statusLabel(leak.status)} · {n(leak.lossPerDay)} {c.perDay}</small></div>
                        <button type="button" className="db-btn tiny" onClick={action.run}>{action.label}</button>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="db-hint">{c.noLeaksOnPipe}</p>}
              <button type="button" className="db-btn ghost" onClick={() => setModal({ kind: 'leak', pipeId: pipe.id })}><Icon name="plus" size={14} />{c.recordForPipe}</button>
            </div>
          </aside>
        </section>

        <section className="db-panel" style={stagger(3)}>
          <header className="db-panel-head">
            <div><span>{c.auditEyebrow}</span><h2>{c.auditTitle}</h2><p>{c.auditLead}</p></div>
            {state.audit.length > 8 && (
              <button type="button" className="db-btn" onClick={() => setShowAllAudit(value => !value)}>{showAllAudit ? c.showLess : `${c.showAll} (${state.audit.length})`}</button>
            )}
          </header>
          {auditRows.length ? <AuditList rows={auditRows} t={t} when={when} /> : <Empty title={c.noAudit} />}
        </section>
      </>
    )
  }

  /* ================================================================ bölgeler */

  const renderZones = () => {
    const ranked = [...zones].map((zone, index) => {
      const pressure = zonePressure(state, zone, reachable)
      const cut = !reachable.has(zone.id)
      const low = !cut && zone.minPressure !== undefined && pressure < zone.minPressure
      return { zone, pressure, cut, low, rank: cut ? 0 : low ? 1 : 2, index }
    }).sort((a, b) => a.rank - b.rank || a.index - b.index)
    const recent = [...state.readings].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
    return (
      <>
        <section className="db-hero" style={stagger(0)}>
          <div>
            <span>{c.zonesEyebrow}</span>
            <h1>{c.zonesTitle}</h1>
            <p>{c.zonesLead}</p>
          </div>
        </section>
        <section className="db-zone-grid" style={stagger(1)}>
          {ranked.map(({ zone, pressure, cut, low }, index) => {
            const series = zoneReadings(state, zone.id).slice(-7)
            const last = series.at(-1)
            return (
              <article key={zone.id} className={`db-zone ${cut ? 'is-cut' : ''} ${low ? 'is-low' : ''}`} style={stagger(index)}>
                <header>
                  <b>{t(zone.label)}</b>
                  {cut ? <span className="db-chip critical">{c.noFlow}</span> : low ? <span className="db-chip high">{c.lowPressure}</span> : <span className="db-chip ok">{c.atTarget}</span>}
                </header>
                <div className="db-zone-gauge">
                  <b>{n(pressure, 1)}<em>{c.bar}</em></b>
                  <small>{c.target} {n(zone.targetPressure ?? 0, 1)} · {c.threshold} {n(zone.minPressure ?? 0, 1)}</small>
                </div>
                <div className="db-zone-spark">
                  <Sparkline values={series.map(reading => reading.pressure)} threshold={zone.minPressure} target={zone.targetPressure} label={`${t(zone.label)} · ${c.pressure}`} />
                  <span>{c.last7}</span>
                </div>
                <dl>
                  <div><dt>{c.nightFlow}</dt><dd>{last ? `${n(last.nightFlow)} ${c.perHour}` : '—'}</dd></div>
                  <div><dt>{c.demand}</dt><dd>{n(zone.demand)} m³</dd></div>
                  <div><dt>{c.households.replace(/^./, ch => ch.toLocaleUpperCase(tag))}</dt><dd>{n(zone.households || 0)}</dd></div>
                  <div><dt>{c.share}</dt><dd>{pct((zone.demand / totals.supplied) * 100)}</dd></div>
                </dl>
                <footer>
                  <button type="button" className="db-btn primary" onClick={() => setModal({ kind: 'reading', zoneId: zone.id })}><Icon name="reading" size={14} />{c.enterReading}</button>
                  <button type="button" className="db-btn" onClick={() => setModal({ kind: 'settings', zoneId: zone.id })}>{c.zoneSettings}</button>
                </footer>
              </article>
            )
          })}
        </section>
        <section className="db-panel" style={stagger(2)}>
          <header className="db-panel-head">
            <div><span>{c.readingsEyebrow}</span><h2>{c.readingsTitle}</h2></div>
            <button type="button" className="db-btn" onClick={() => setModal({ kind: 'reading' })}><Icon name="plus" size={14} />{c.addReading}</button>
          </header>
          {recent.length ? (
            <div className="db-table-wrap">
              <table className="db-table is-cards">
                <thead><tr><th>{c.zone}</th><th>{c.time}</th><th className="is-right">{c.pressure}</th><th className="is-right">{c.nightFlow}</th><th>{c.status}</th></tr></thead>
                <tbody>
                  {recent.map((reading, index) => {
                    const zone = nodeOf(state, reading.zoneId)
                    const low = zone.minPressure !== undefined && reading.pressure < zone.minPressure
                    const above = zone.targetPressure !== undefined && reading.pressure >= zone.targetPressure
                    return (
                      <tr key={reading.id} className="dk-row" style={stagger(index)}>
                        <td data-label={c.zone}><b>{t(zone.label)}</b></td>
                        <td className="db-mono" data-label={c.time}>{when(reading.at)}</td>
                        <td className={`is-right db-mono ${low ? 'is-warn' : ''}`} data-label={c.pressure}>{n(reading.pressure, 1)} {c.bar}</td>
                        <td className="is-right db-mono" data-label={c.nightFlow}>{n(reading.nightFlow)} {c.perHour}</td>
                        <td data-label={c.status}>{low ? <span className="db-chip high">{c.belowThreshold}</span> : <span className={`db-chip ${above ? 'ok' : ''}`}>{above ? c.aboveTarget : c.atTarget}</span>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty title={c.noReadings} />}
        </section>
      </>
    )
  }

  /* ================================================================ kayıtlar */

  const [query, setQuery] = useState('')
  const [sevFilter, setSevFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [pipeFilter, setPipeFilter] = useState('all')

  const filteredLeaks = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(tag)
    return state.leaks.filter(leak => {
      if (sevFilter !== 'all' && leak.severity !== sevFilter) return false
      if (statusFilter !== 'all' && leak.status !== statusFilter) return false
      if (pipeFilter !== 'all' && leak.pipeId !== pipeFilter) return false
      if (!needle) return true
      const hay = `${t(leak.title)} ${t(leak.note)} ${pipeName(leak.pipeId)} ${t(nodeOf(state, pipeOf(state, leak.pipeId).to).label)}`.toLocaleLowerCase(tag)
      return hay.includes(needle)
    })
  }, [state, query, sevFilter, statusFilter, pipeFilter, tag, t])

  const leakAccessors = useMemo(() => ({
    line: (leak: Leak) => leak.pipeId,
    title: (leak: Leak) => leak.title[locale],
    severity: (leak: Leak) => SEV_RANK[leak.severity],
    nightFlow: (leak: Leak) => leak.nightFlow,
    loss: (leak: Leak) => leak.lossPerDay,
    status: (leak: Leak) => STATUS_RANK[leak.status],
    reported: (leak: Leak) => leak.reportedAt
  }), [locale])
  const leakSort = useSort(filteredLeaks, leakAccessors, { key: 'reported', direction: 'desc' })

  const renderLeaks = () => {
    const open = state.leaks.filter(leak => leak.status === 'open')
    const isolated = state.leaks.filter(leak => leak.status === 'isolated')
    const repairing = state.leaks.filter(leak => leak.status === 'repairing')
    const repaired30 = state.leaks.filter(leak => leak.status === 'repaired' && leak.repairedAt && daysAgo(leak.repairedAt) <= 30)
    const activeShown = filteredLeaks.filter(isActive).reduce((sum, leak) => sum + leak.lossPerDay, 0)
    const filtersOn = query || sevFilter !== 'all' || statusFilter !== 'all' || pipeFilter !== 'all'
    const clearFilters = () => { setQuery(''); setSevFilter('all'); setStatusFilter('all'); setPipeFilter('all') }
    return (
      <>
        <section className="db-hero" style={stagger(0)}>
          <div>
            <span>{c.leaksEyebrow}</span>
            <h1>{c.leaksTitle}</h1>
            <p>{c.leaksLead}</p>
          </div>
        </section>

        <section className="db-summary" style={stagger(1)}>
          <button type="button" className={`db-sum ${statusFilter === 'open' ? 'is-on' : ''}`} onClick={() => setStatusFilter(statusFilter === 'open' ? 'all' : 'open')}>
            <span>{c.summaryOpen}</span><b>{n(open.length)}</b><small>{n(open.reduce((sum, leak) => sum + leak.lossPerDay, 0))} {c.perDay}</small>
          </button>
          <button type="button" className={`db-sum ${statusFilter === 'isolated' ? 'is-on' : ''}`} onClick={() => setStatusFilter(statusFilter === 'isolated' ? 'all' : 'isolated')}>
            <span>{c.summaryIsolated}</span><b>{n(isolated.length)}</b><small>{n(isolated.reduce((sum, leak) => sum + leak.lossPerDay, 0))} {c.perDay}</small>
          </button>
          <button type="button" className={`db-sum ${statusFilter === 'repairing' ? 'is-on' : ''}`} onClick={() => setStatusFilter(statusFilter === 'repairing' ? 'all' : 'repairing')}>
            <span>{c.summaryRepairing}</span><b>{n(repairing.length)}</b><small>{n(repairing.reduce((sum, leak) => sum + leak.lossPerDay, 0))} {c.perDay}</small>
          </button>
          <button type="button" className={`db-sum is-ok ${statusFilter === 'repaired' ? 'is-on' : ''}`} onClick={() => setStatusFilter(statusFilter === 'repaired' ? 'all' : 'repaired')}>
            <span>{c.summaryRepaired30}</span><b>{n(repaired30.length)}</b><small>{n(repaired30.reduce((sum, leak) => sum + (leak.actualLoss ?? leak.lossPerDay), 0))} {c.perDay}</small>
          </button>
        </section>

        <section className="db-panel" style={stagger(2)}>
          <div className="db-toolbar">
            <label className="db-search">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={c.searchHint} aria-label={c.search} />
            </label>
            <Select hideLabel label={c.severity} value={sevFilter} onChange={setSevFilter} options={[{ value: 'all', label: c.allSeverities }, ...SEVERITIES.map(value => ({ value, label: sevLabel(value) }))]} />
            <Select hideLabel label={c.status} value={statusFilter} onChange={setStatusFilter} options={[{ value: 'all', label: c.allStatuses }, ...STATUSES.map(value => ({ value, label: statusLabel(value) }))]} />
            <Select hideLabel label={c.line} value={pipeFilter} onChange={setPipeFilter} options={[{ value: 'all', label: c.allPipes }, ...state.pipes.map(pipe => ({ value: pipe.id, label: pipeTitle(pipe.id) }))]} />
            <span className="db-toolbar-count">{n(leakSort.sorted.length)} {c.recordsShown}</span>
          </div>

          {leakSort.sorted.length ? (
            <div className="db-table-wrap">
              <table className="db-table db-leaks is-cards">
                <thead>
                  <tr>
                    <SortHeader sortKey="line" sort={leakSort.sort} onToggle={leakSort.toggle}>{c.line}</SortHeader>
                    <SortHeader sortKey="title" sort={leakSort.sort} onToggle={leakSort.toggle}>{c.record}</SortHeader>
                    <SortHeader sortKey="severity" sort={leakSort.sort} onToggle={leakSort.toggle}>{c.severity}</SortHeader>
                    <SortHeader sortKey="nightFlow" sort={leakSort.sort} onToggle={leakSort.toggle} align="right">{c.nightFlow}</SortHeader>
                    <SortHeader sortKey="loss" sort={leakSort.sort} onToggle={leakSort.toggle} align="right">{c.estLoss}</SortHeader>
                    <SortHeader sortKey="status" sort={leakSort.sort} onToggle={leakSort.toggle}>{c.status}</SortHeader>
                    <SortHeader sortKey="reported" sort={leakSort.sort} onToggle={leakSort.toggle}>{c.reported}</SortHeader>
                    <th className="is-right">{c.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {leakSort.sorted.map((leak, index) => {
                    const action = transitionFor(leak)
                    const repair = leak.repairId ? repairOf(state, leak.repairId) : undefined
                    return (
                      <tr key={leak.id} className={`dk-row is-${leak.status}`} style={stagger(index)}>
                        <td data-label={c.line}><button type="button" className="db-link db-mono" onClick={() => openPipe(leak.pipeId)} aria-label={`${c.openOnSchema}: ${pipeName(leak.pipeId)}`}>{pipeName(leak.pipeId)}</button><small>{t(nodeOf(state, pipeOf(state, leak.pipeId).to).label)}</small></td>
                        <td className="db-cell-title" data-label={c.record}><b>{t(leak.title)}</b><small>{sourceLabel(leak.source)}{repair ? ` · ${repair.number} · ${t(crewOf(state, repair.crewId)!.name)}` : ''}</small><p>{t(leak.note)}</p></td>
                        <td data-label={c.severity}><span className={`db-chip ${leak.severity}`}>{sevLabel(leak.severity)}</span></td>
                        <td className="is-right db-mono" data-label={c.nightFlow}>{leak.nightFlow ? `${n(leak.nightFlow)} ${c.perHour}` : '—'}</td>
                        <td className={`is-right db-mono ${isActive(leak) ? 'is-loss' : ''}`} data-label={c.estLoss}>{leak.status === 'repaired' && leak.actualLoss !== undefined ? <><s>{n(leak.lossPerDay)}</s> {n(leak.actualLoss)}</> : n(leak.lossPerDay)} {c.perDay}</td>
                        <td data-label={c.status}><span className={`db-chip state-${leak.status}`}>{statusLabel(leak.status)}</span></td>
                        <td className="db-mono" data-label={c.reported}><b>{dayLabel(leak.reportedAt)}</b><small>{clock(leak.reportedAt)}</small></td>
                        <td className="db-actions">
                          <button type="button" className={`db-btn tiny ${action.tone === 'primary' ? 'primary' : ''}`} onClick={action.run}>{action.label}</button>
                          <button type="button" className="db-icon" onClick={() => openPipe(leak.pipeId)} aria-label={c.openOnSchema} title={c.openOnSchema}><Icon name="map" size={15} /></button>
                          <button type="button" className="db-icon" onClick={() => setModal({ kind: 'leak', leakId: leak.id })} aria-label={c.edit} title={c.edit}><Icon name="edit" size={15} /></button>
                          <button type="button" className="db-icon is-danger" onClick={() => setModal({ kind: 'remove', leakId: leak.id })} aria-label={c.remove} title={c.remove}><Icon name="trash" size={15} /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr><td colSpan={4}>{c.totalEstimate}</td><td className="is-right db-mono is-loss"><b>{n(activeShown)}</b> {c.perDay}</td><td colSpan={3} /></tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <Empty title={c.emptyLeaks} detail={c.emptyLeaksHint} action={
              <div className="db-empty-actions">
                {filtersOn && <button type="button" className="db-btn" onClick={clearFilters}>{c.clearFilters}</button>}
                <button type="button" className="db-btn primary" onClick={() => setModal({ kind: 'leak' })}><Icon name="plus" size={14} />{c.addLeak}</button>
              </div>
            } />
          )}
        </section>
      </>
    )
  }

  /* ================================================================ onarımlar */

  const repairAccessors = useMemo(() => ({
    number: (repair: Repair) => repair.number,
    line: (repair: Repair) => repair.pipeId,
    crew: (repair: Repair) => crewOf(state, repair.crewId)?.name[locale] ?? '',
    planned: (repair: Repair) => repair.plannedDate,
    status: (repair: Repair) => REPAIR_RANK[repair.status]
  }), [state, locale])
  const repairSort = useSort(state.repairs, repairAccessors, { key: 'status', direction: 'asc' })

  const renderRepairs = () => {
    const planned = state.repairs.filter(repair => repair.status === 'planned')
    const onsite = state.repairs.filter(repair => repair.status === 'onsite')
    const done = state.repairs.filter(repair => repair.status === 'done')
    const today = todayISO()
    return (
      <>
        <section className="db-hero" style={stagger(0)}>
          <div>
            <span>{c.repairsEyebrow}</span>
            <h1>{c.repairsTitle}</h1>
            <p>{c.repairsLead}</p>
          </div>
        </section>
        <section className="db-summary three" style={stagger(1)}>
          <div className="db-sum"><span>{c.planned_}</span><b>{n(planned.length)}</b><small>{planned.filter(repair => repair.plannedDate < today).length ? `${planned.filter(repair => repair.plannedDate < today).length} ${c.overdue}` : '—'}</small></div>
          <div className="db-sum is-warn"><span>{c.onsite}</span><b>{n(onsite.length)}</b><small>{onsite.map(repair => pipeName(repair.pipeId)).join(' · ') || '—'}</small></div>
          <div className="db-sum is-ok"><span>{c.done}</span><b>{n(done.length)}</b><small>{n(done.reduce((sum, repair) => sum + (leakOf(state, repair.leakId)?.actualLoss ?? 0), 0))} {c.perDay}</small></div>
        </section>
        <section className="db-panel" style={stagger(2)}>
          {repairSort.sorted.length ? (
            <div className="db-table-wrap">
              <table className="db-table db-repairs is-cards">
                <thead>
                  <tr>
                    <SortHeader sortKey="number" sort={repairSort.sort} onToggle={repairSort.toggle}>{c.workOrder}</SortHeader>
                    <SortHeader sortKey="line" sort={repairSort.sort} onToggle={repairSort.toggle}>{c.line}</SortHeader>
                    <th>{c.record}</th>
                    <SortHeader sortKey="crew" sort={repairSort.sort} onToggle={repairSort.toggle}>{c.crew}</SortHeader>
                    <SortHeader sortKey="planned" sort={repairSort.sort} onToggle={repairSort.toggle}>{c.planned}</SortHeader>
                    <SortHeader sortKey="status" sort={repairSort.sort} onToggle={repairSort.toggle}>{c.status}</SortHeader>
                    <th className="is-right">{c.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {repairSort.sorted.map((repair, index) => {
                    const leak = leakOf(state, repair.leakId)
                    const overdue = repair.status !== 'done' && repair.plannedDate < today
                    return (
                      <tr key={repair.id} className={`dk-row is-${repair.status}`} style={stagger(index)}>
                        <td className="db-mono" data-label={c.workOrder}><b>{repair.number}</b><small>{when(repair.createdAt)}</small></td>
                        <td data-label={c.line}><button type="button" className="db-link db-mono" onClick={() => openPipe(repair.pipeId)}>{pipeName(repair.pipeId)}</button><small>{t(nodeOf(state, pipeOf(state, repair.pipeId).to).label)}</small></td>
                        <td className="db-cell-title" data-label={c.record}>{leak ? <><b>{t(leak.title)}</b><small><span className={`db-chip ${leak.severity}`}>{sevLabel(leak.severity)}</span> {n(leak.lossPerDay)} {c.perDay}</small></> : '—'}</td>
                        <td data-label={c.crew}><b>{t(crewOf(state, repair.crewId)!.name)}</b></td>
                        <td className={`db-mono ${overdue ? 'is-warn' : ''}`} data-label={c.planned}><b>{dateOnly(repair.plannedDate)}</b><small>{overdue ? c.overdue : repair.doneAt ? when(repair.doneAt) : repair.onsiteAt ? when(repair.onsiteAt) : fullDate(repair.plannedDate)}</small></td>
                        <td data-label={c.status}><span className={`db-chip repair-${repair.status}`}>{repair.status === 'planned' ? c.planned_ : repair.status === 'onsite' ? c.onsite : c.done}</span></td>
                        <td className="db-actions">
                          {repair.status === 'planned' && <button type="button" className="db-btn tiny" onClick={() => markOnsite(repair.id)}>{c.markOnsite}</button>}
                          {repair.status !== 'done' && <button type="button" className="db-btn tiny primary" onClick={() => setModal({ kind: 'close', leakId: repair.leakId })}>{c.complete}</button>}
                          <button type="button" className="db-icon" onClick={() => openPipe(repair.pipeId)} aria-label={c.openOnSchema} title={c.openOnSchema}><Icon name="map" size={15} /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty title={c.noRepairs} detail={c.noRepairsHint} action={<button type="button" className="db-btn primary" onClick={() => setModal({ kind: 'assign' })}><Icon name="plus" size={14} />{c.assignCrew}</button>} />}
        </section>
        <section className="db-panel" style={stagger(3)}>
          <header className="db-panel-head">
            <div><span>{c.auditEyebrow}</span><h2>{c.auditTitle}</h2><p>{c.auditLead}</p></div>
          </header>
          <AuditList rows={state.audit} t={t} when={when} columns />
        </section>
      </>
    )
  }

  /* ================================================================ kabuk */

  const primary: { label: string; run: () => void } =
    view === 'zones' ? { label: c.addReading, run: () => setModal({ kind: 'reading' }) }
      : view === 'repairs' ? { label: c.assignCrew, run: () => setModal({ kind: 'assign' }) }
        : { label: c.addLeak, run: () => setModal({ kind: 'leak', pipeId: view === 'network' ? activePipe : undefined }) }

  const openCount = state.leaks.filter(leak => leak.status === 'open').length
  const activeRepairs = state.repairs.filter(repair => repair.status !== 'done').length

  const content = view === 'network' ? renderNetwork() : view === 'zones' ? renderZones() : view === 'leaks' ? renderLeaks() : renderRepairs()

  return (
    <div className="db-app dk" lang={locale === 'TR' ? 'tr' : 'en'}>
      <header className="db-header">
        <button className="db-brand" onClick={() => go('network')} aria-label={c.brand}>
          <i aria-hidden="true"><Drop /></i>
          <span><b>{c.brand}</b><small>{c.tagline}</small></span>
        </button>
        <nav aria-label={c.nav}>
          {NAV.map(key => (
            <button key={key} className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined} onClick={() => go(key)}>
              {c[key]}
              {key === 'leaks' && openCount > 0 && <i className="db-badge">{openCount}</i>}
              {key === 'repairs' && activeRepairs > 0 && <i className="db-badge">{activeRepairs}</i>}
            </button>
          ))}
        </nav>
        <div className="db-tools">
          <button className="db-btn primary db-primary" onClick={primary.run}><Icon name="plus" size={15} /><span>{primary.label}</span></button>
          <button className="db-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')} aria-label={c.lang}>
            <b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span>
          </button>
          <button className="db-btn db-reset" onClick={() => { setState(resetDebiState()); setModal(null); setNotice({ text: c.resetDone }) }} aria-label={c.reset} title={c.reset}>
            <Icon name="reset" size={14} /><span>{c.reset}</span>
          </button>
        </div>
      </header>

      <main className="db-main" key={view}>{content}</main>

      {notice && (
        <div className={`db-notice dk-rise ${notice.tone === 'warn' ? 'is-warn' : ''}`} role="status">
          <Icon name="check" size={15} />
          <span>{notice.text}</span>
          {notice.undo && <button type="button" className="db-undo" onClick={undo}>{c.undo}</button>}
        </div>
      )}

      {modal?.kind === 'leak' && (
        <LeakForm
          key={modal.leakId || modal.pipeId || 'new'}
          state={state} c={c} locale={locale} tag={tag} t={t} pipeTitle={pipeTitle}
          leak={modal.leakId ? leakOf(state, modal.leakId) : undefined} pipeId={modal.pipeId}
          onCancel={() => setModal(null)}
          onSubmit={draft => (modal.leakId ? updateLeak(modal.leakId, draft) : createLeak(draft))}
        />
      )}
      {modal?.kind === 'assign' && (
        <AssignForm state={state} c={c} t={t} tag={tag} n={n} pipeTitle={pipeTitle} leakId={modal.leakId} onCancel={() => setModal(null)} onSubmit={assignCrew} />
      )}
      {modal?.kind === 'close' && leakOf(state, modal.leakId) && (
        <CloseForm state={state} c={c} t={t} tag={tag} n={n} leak={leakOf(state, modal.leakId)!} onCancel={() => setModal(null)} onSubmit={(loss, note) => closeRepair(modal.leakId, loss, note)} />
      )}
      {modal?.kind === 'reading' && (
        <ReadingForm state={state} c={c} t={t} tag={tag} zoneId={modal.zoneId} onCancel={() => setModal(null)} onSubmit={addReading} />
      )}
      {modal?.kind === 'settings' && (
        <SettingsForm c={c} t={t} tag={tag} zone={nodeOf(state, modal.zoneId)} onCancel={() => setModal(null)} onSubmit={(target, min, households) => saveZoneSettings(modal.zoneId, target, min, households)} />
      )}
      {modal?.kind === 'remove' && leakOf(state, modal.leakId) && (
        <Modal title={c.removeTitle} lead={<>{pipeName(leakOf(state, modal.leakId)!.pipeId)} · {t(leakOf(state, modal.leakId)!.title)}</>} onClose={() => setModal(null)} onSubmit={() => removeLeak(modal.leakId)}
          footer={<><button type="button" className="db-btn" onClick={() => setModal(null)}>{c.cancel}</button><button type="submit" className="db-btn danger">{c.remove}</button></>}>
          <p className="db-modal-text">{c.removeHint}</p>
        </Modal>
      )}
    </div>
  )
}

/* ===================================================================== */
/* alt bileşenler                                                         */

function AuditList({ rows, t, when, columns }: { rows: AuditEntry[]; t: (value: Bilingual) => string; when: (stamp: string) => string; columns?: boolean }) {
  const iconFor: Record<AuditKind, keyof typeof icons> = { valve: 'valve', leak: 'leak', repair: 'repair', reading: 'reading', zone: 'zone' }
  return (
    <ol className={`db-audit ${columns ? 'is-columns' : ''}`}>
      {rows.map((entry, index) => (
        <li key={entry.id} className={`dk-row kind-${entry.kind}`} style={stagger(index)}>
          <i aria-hidden="true"><Icon name={iconFor[entry.kind]} size={14} /></i>
          <div>
            <b>{t(entry.title)}</b>
            {entry.detail && <p>{t(entry.detail)}</p>}
          </div>
          <span className="db-audit-meta"><em>{t(entry.actor)}</em><small>{when(entry.at)}</small></span>
        </li>
      ))}
    </ol>
  )
}

type FormCommon = { state: DebiState; c: Copy; t: (value: Bilingual) => string; tag: string }

function LeakForm({ state, c, locale, tag, pipeTitle, leak, pipeId, onCancel, onSubmit }: FormCommon & {
  locale: Locale
  pipeTitle: (id: string) => string
  leak?: Leak
  pipeId?: string
  onCancel: () => void
  onSubmit: (draft: { pipeId: string; severity: Severity; source: LeakSource; title: string; note: string; nightFlow: number; lossPerDay: number }) => void
}) {
  const [draft, setDraft] = useState({
    pipeId: leak?.pipeId ?? pipeId ?? state.pipes[0].id,
    severity: leak?.severity ?? ('high' as Severity),
    source: leak?.source ?? ('nightFlow' as LeakSource),
    title: leak ? leak.title[locale] : '',
    note: leak ? leak.note[locale] : '',
    nightFlow: leak?.nightFlow ?? 0,
    lossPerDay: leak?.lossPerDay ?? 0
  })
  const [touched, setTouched] = useState(false)
  const errors = {
    title: draft.title.trim() ? '' : c.required,
    lossPerDay: draft.lossPerDay > 0 ? '' : c.positive
  }
  const valid = !errors.title && !errors.lossPerDay
  const sevLabel = (severity: Severity) => c[severity]
  const srcLabel = (source: LeakSource) => (source === 'nightFlow' ? c.srcNightFlow : source === 'field' ? c.srcField : source === 'pressure' ? c.srcPressure : c.srcComplaint)
  return (
    <Modal
      title={leak ? c.editLeak : c.newLeak}
      lead={pipeTitle(draft.pipeId)}
      wide
      onClose={onCancel}
      onSubmit={() => { setTouched(true); if (valid) onSubmit(draft) }}
      footer={<><button type="button" className="db-btn" onClick={onCancel}>{c.cancel}</button><button type="submit" className="db-btn primary">{leak ? c.save : c.create}</button></>}
    >
      <div className="db-form-grid">
        <div className="db-span-2">
          <TextField label={c.title} value={draft.title} onChange={value => setDraft({ ...draft, title: value })} placeholder={c.titleHint} maxLength={80} />
          {touched && errors.title && <small className="dk-field__hint is-error" role="alert">{errors.title}</small>}
        </div>
        <div className="db-span-2">
          <Select label={c.line} value={draft.pipeId} onChange={value => setDraft({ ...draft, pipeId: value })} options={state.pipes.map(pipe => ({ value: pipe.id, label: pipeTitle(pipe.id), hint: `${pipe.diameter} mm` }))} />
        </div>
        <Select label={c.severity} value={draft.severity} onChange={value => setDraft({ ...draft, severity: value as Severity })} options={SEVERITIES.map(value => ({ value, label: sevLabel(value) }))} />
        <Select label={c.source} value={draft.source} onChange={value => setDraft({ ...draft, source: value as LeakSource })} options={SOURCES.map(value => ({ value, label: srcLabel(value) }))} />
        <DecimalField label={c.nightFlowField} value={draft.nightFlow} onChange={value => setDraft({ ...draft, nightFlow: value })} suffix={c.perHour} min={0} max={999} digits={0} locale={tag} />
        <DecimalField label={c.estLossField} value={draft.lossPerDay} onChange={value => setDraft({ ...draft, lossPerDay: value })} suffix={c.perDay} min={0} max={99_999} digits={0} locale={tag} error={touched ? errors.lossPerDay : ''} />
        <div className="db-span-2">
          <TextArea label={c.note} value={draft.note} onChange={value => setDraft({ ...draft, note: value })} placeholder={c.noteHint} />
        </div>
      </div>
    </Modal>
  )
}

function AssignForm({ state, c, t, n, pipeTitle, leakId, onCancel, onSubmit }: FormCommon & {
  n: (value: number, digits?: number) => string
  pipeTitle: (id: string) => string
  leakId?: string
  onCancel: () => void
  onSubmit: (leakId: string, crewId: string, plannedDate: string) => void
}) {
  const candidates = state.leaks.filter(leak => (leak.status === 'open' || leak.status === 'isolated') && !leak.repairId)
  const [leak, setLeak] = useState(leakId ?? candidates[0]?.id ?? '')
  const [crew, setCrew] = useState(state.crews[0].id)
  const [date, setDate] = useState(todayISO())
  const chosen = leakOf(state, leak)
  return (
    <Modal
      title={c.assignTitle}
      lead={chosen ? `${pipeTitle(chosen.pipeId)} · ${t(chosen.title)} · ${n(chosen.lossPerDay)} ${c.perDay}` : undefined}
      onClose={onCancel}
      onSubmit={() => { if (chosen && date) onSubmit(chosen.id, crew, date) }}
      footer={<><button type="button" className="db-btn" onClick={onCancel}>{c.cancel}</button><button type="submit" className="db-btn primary" disabled={!chosen || !date}>{c.assign}</button></>}
    >
      {candidates.length ? (
        <div className="db-form-grid">
          <div className="db-span-2">
            <Select label={c.leakField} value={leak} onChange={setLeak} wide options={candidates.map(item => ({ value: item.id, label: `${pipeName(item.pipeId)} · ${t(item.title)}`, hint: c[item.status] }))} />
          </div>
          <Select label={c.crew} value={crew} onChange={setCrew} options={state.crews.map(item => ({ value: item.id, label: t(item.name) }))} />
          <StampField label={c.plannedDate} type="date" value={date} onChange={setDate} min={todayISO()} />
        </div>
      ) : <p className="db-modal-text">{c.noAssignable}</p>}
    </Modal>
  )
}

function CloseForm({ c, t, tag, n, leak, state, onCancel, onSubmit }: FormCommon & {
  n: (value: number, digits?: number) => string
  leak: Leak
  onCancel: () => void
  onSubmit: (actualLoss: number, note: string) => void
}) {
  const [loss, setLoss] = useState(leak.lossPerDay)
  const [note, setNote] = useState('')
  const repair = leak.repairId ? repairOf(state, leak.repairId) : undefined
  return (
    <Modal
      title={c.closeTitle}
      lead={`${pipeName(leak.pipeId)} · ${t(leak.title)}${repair ? ` · ${repair.number}` : ''}`}
      onClose={onCancel}
      onSubmit={() => onSubmit(loss, note.trim())}
      footer={<><button type="button" className="db-btn" onClick={onCancel}>{c.cancel}</button><button type="submit" className="db-btn primary">{c.closeAction}</button></>}
    >
      <div className="db-form-grid">
        <DecimalField label={c.actualLoss} value={loss} onChange={setLoss} suffix={c.perDay} min={0} max={99_999} digits={0} locale={tag} hint={`${c.estLoss}: ${n(leak.lossPerDay)} ${c.perDay}`} />
        <div className="db-span-2">
          <TextArea label={c.repairNote} value={note} onChange={setNote} placeholder={c.repairNoteHint} />
        </div>
      </div>
    </Modal>
  )
}

function ReadingForm({ state, c, t, tag, zoneId, onCancel, onSubmit }: FormCommon & {
  zoneId?: string
  onCancel: () => void
  onSubmit: (zoneId: string, pressure: number, nightFlow: number, at: string) => void
}) {
  const zones = districts(state)
  const [zone, setZone] = useState(zoneId ?? zones[0].id)
  const last = latestReading(state, zone)
  const [pressure, setPressure] = useState(last?.pressure ?? 4)
  const [flow, setFlow] = useState(last?.nightFlow ?? 15)
  const [at, setAt] = useState(nowStamp())
  const node = nodeOf(state, zone)
  const low = node.minPressure !== undefined && pressure < node.minPressure
  return (
    <Modal
      title={c.readingTitle}
      lead={`${t(node.label)} · ${c.target} ${(node.targetPressure ?? 0).toLocaleString(tag, { minimumFractionDigits: 1 })} ${c.bar} · ${c.threshold} ${(node.minPressure ?? 0).toLocaleString(tag, { minimumFractionDigits: 1 })} ${c.bar}`}
      onClose={onCancel}
      onSubmit={() => { if (at) onSubmit(zone, pressure, flow, at) }}
      footer={<><button type="button" className="db-btn" onClick={onCancel}>{c.cancel}</button><button type="submit" className="db-btn primary" disabled={!at}>{c.addReadingAction}</button></>}
    >
      <div className="db-form-grid">
        <div className="db-span-2">
          <Select label={c.zone} value={zone} onChange={value => { setZone(value); const reading = latestReading(state, value); if (reading) { setPressure(reading.pressure); setFlow(reading.nightFlow) } }} options={zones.map(item => ({ value: item.id, label: t(item.label) }))} />
        </div>
        <DecimalField label={c.pressureField} value={pressure} onChange={setPressure} suffix={c.bar} min={0} max={12} digits={1} locale={tag} hint={low ? <span className="is-warn">{c.lowPressure}</span> : undefined} />
        <DecimalField label={c.nightFlowField} value={flow} onChange={setFlow} suffix={c.perHour} min={0} max={999} digits={0} locale={tag} />
        <div className="db-span-2">
          <StampField label={c.readingTime} value={at} onChange={setAt} max={nowStamp()} />
        </div>
      </div>
    </Modal>
  )
}

function SettingsForm({ c, t, tag, zone, onCancel, onSubmit }: { c: Copy; t: (value: Bilingual) => string; tag: string; zone: NetNode; onCancel: () => void; onSubmit: (target: number, min: number, households: number) => void }) {
  const [target, setTarget] = useState(zone.targetPressure ?? 4)
  const [min, setMin] = useState(zone.minPressure ?? 3.4)
  const [households, setHouseholds] = useState(zone.households ?? 0)
  const error = min >= target ? c.thresholdRule : ''
  return (
    <Modal
      title={c.settingsTitle}
      lead={t(zone.label)}
      onClose={onCancel}
      onSubmit={() => { if (!error) onSubmit(target, min, households) }}
      footer={<><button type="button" className="db-btn" onClick={onCancel}>{c.cancel}</button><button type="submit" className="db-btn primary" disabled={!!error}>{c.save}</button></>}
    >
      <div className="db-form-grid">
        <DecimalField label={c.targetField} value={target} onChange={setTarget} suffix={c.bar} min={1} max={10} digits={1} locale={tag} />
        <DecimalField label={c.thresholdField} value={min} onChange={setMin} suffix={c.bar} min={0.5} max={10} digits={1} locale={tag} error={error} />
        <div className="db-span-2">
          <DecimalField label={c.householdsField} value={households} onChange={setHouseholds} min={0} max={999_999} digits={0} locale={tag} />
        </div>
      </div>
    </Modal>
  )
}
