import { SCENARIO_NOW_TIME } from './data'
import type { DelayRecord, Flight, KalkisState, Risk, ServiceTask, TaskState } from './types'

const MINUTE = 60_000

/** 'YYYY-MM-DDTHH:mm' → yerel saatle ms */
export const parseLocal = (value: string) => new Date(value).getTime()

const pad = (value: number) => String(value).padStart(2, '0')

/** ms → 'YYYY-MM-DDTHH:mm' (yerel) */
export function toLocalISO(ms: number) {
  const date = new Date(ms)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 'HH:mm' parçasını verir */
export const timePart = (value: string) => value.slice(11, 16)

/** Simülasyon saati: senaryo "şimdi"si + kayıtlı ofset + oturum içi tik */
export function simNow(state: KalkisState, tick: number) {
  return parseLocal(`${state.day}T${SCENARIO_NOW_TIME}`) + (state.clockOffset + tick) * MINUTE
}

/** Park anından itibaren geçen dakika; kalkmış uçuşta donar */
export function elapsedOf(flight: Flight, nowMs: number) {
  if (flight.status === 'departed' && flight.offBlocksMinute !== undefined) return flight.offBlocksMinute
  return Math.max(0, Math.floor((nowMs - parseLocal(flight.onBlocks)) / MINUTE))
}

export interface ScheduleRow {
  task: ServiceTask
  /** Gecikmesiz, gerçekleşensiz plan */
  plannedStart: number
  plannedEnd: number
  /** Tahmin: gerçekleşen varsa o, yoksa zincirden */
  start: number
  end: number
  /** Kayıtlı gecikme dakikası */
  logged: number
  /** Kendi uzaması: kayıtlı gecikme + süre aşımı (erken bitişte negatif) */
  own: number
  /** Üstten devralınan kayma */
  inherited: number
  state: TaskState
  /** Manuel olarak başlatılmış mı (otomatik ilerleyenden ayrı) */
  manual: boolean
}

export interface FlightSchedule {
  flight: Flight
  rows: ScheduleRow[]
  elapsed: number
  /** Son görevin tahmini bitişi, park anından dakika */
  finish: number
  /** Planlı yer süresine göre aşım (dk, ≥0) */
  overrun: number
  remaining: number
  risk: Risk
  plannedDepMs: number
  forecastDepMs: number
  span: number
  /** Sıradaki başlamamış görev */
  next?: ScheduleRow
  /** Şu an süren görev sayısı */
  running: number
}

export const riskOf = (overrun: number, lateRunning = false): Risk =>
  overrun > 10 ? 'delayed' : overrun > 0 || lateRunning ? 'atRisk' : 'onTime'

/**
 * Bağımlılık zinciri: bir görev kayınca onu bekleyenler de kayar. Görevler
 * kullanıcı eklediği sırada olabilir; bağımlılıkları çözülene kadar
 * yinelenir (döngü formda engellenir, yine de koruma var).
 */
export function scheduleOf(flight: Flight, delays: DelayRecord[], nowMs: number): FlightSchedule {
  const elapsed = elapsedOf(flight, nowMs)
  const now = elapsed
  const logged = new Map<string, number>()
  for (const item of delays) if (item.flightId === flight.id) logged.set(item.taskId, (logged.get(item.taskId) || 0) + item.minutes)

  const done = new Map<string, ScheduleRow>()
  let pending = [...flight.tasks]
  let guard = 0
  while (pending.length && guard < 50) {
    guard += 1
    const rest: ServiceTask[] = []
    for (const task of pending) {
      const deps = task.dependsOn.map(id => done.get(id)).filter((row): row is ScheduleRow => !!row)
      const unresolved = task.dependsOn.filter(id => !done.has(id) && flight.tasks.some(item => item.id === id))
      if (unresolved.length) { rest.push(task); continue }
      const plannedStart = Math.max(task.offset, ...deps.map(row => row.plannedEnd))
      const plannedEnd = plannedStart + task.duration
      const extra = logged.get(task.id) || 0
      const manual = task.status !== 'planned'
      const start = task.actualStart ?? Math.max(task.offset, ...deps.map(row => row.end))
      let end: number
      if (task.status === 'done') end = task.actualEnd ?? start + task.duration + extra
      else if (task.status === 'running') end = Math.max(start + task.duration + extra, now)
      else end = start + task.duration + extra
      const own = end - start - task.duration
      const inherited = start - plannedStart
      let state: TaskState
      if (task.status === 'done' || (task.status === 'planned' && end <= now)) state = 'done'
      else if (task.status === 'running' || start <= now) state = own > 0 ? 'late' : 'active'
      else state = 'waiting'
      done.set(task.id, { task, plannedStart, plannedEnd, start, end, logged: extra, own, inherited, state, manual })
    }
    pending = rest
  }
  // Döngüye düşen görevler (olmamalı) bağımsız sayılır
  for (const task of pending) {
    const extra = logged.get(task.id) || 0
    done.set(task.id, { task, plannedStart: task.offset, plannedEnd: task.offset + task.duration, start: task.offset, end: task.offset + task.duration + extra, logged: extra, own: extra, inherited: 0, state: 'waiting', manual: false })
  }

  const rows = flight.tasks.map(task => done.get(task.id)!)
  const departed = flight.status === 'departed' && flight.offBlocksMinute !== undefined
  const finish = departed ? flight.offBlocksMinute! : Math.max(0, ...rows.map(row => row.end))
  const overrun = Math.max(0, finish - flight.plannedGround)
  const lateRunning = rows.some(row => row.state === 'late')
  const onBlocksMs = parseLocal(flight.onBlocks)
  const next = rows.filter(row => row.state === 'waiting').sort((a, b) => a.start - b.start)[0]
  return {
    flight, rows, elapsed, finish, overrun,
    remaining: Math.max(0, finish - elapsed),
    risk: departed ? riskOf(overrun) : riskOf(overrun, lateRunning),
    plannedDepMs: onBlocksMs + flight.plannedGround * MINUTE,
    forecastDepMs: onBlocksMs + finish * MINUTE,
    span: Math.max(finish, flight.plannedGround, elapsed) + 6,
    next,
    running: rows.filter(row => row.state === 'active' || row.state === 'late').length
  }
}

/** Bir gecikme kaydı kalkış tahminini kaç dakika itiyor (zincir emebilir) */
export function impactOf(flight: Flight, delays: DelayRecord[], nowMs: number, delayId: string) {
  const withAll = scheduleOf(flight, delays, nowMs).finish
  const without = scheduleOf(flight, delays.filter(item => item.id !== delayId), nowMs).finish
  return Math.max(0, withAll - without)
}

/** Bu görevi `candidate`e bağlamak döngü yaratır mı? */
export function wouldCycle(tasks: ServiceTask[], taskId: string, candidateId: string) {
  const seen = new Set<string>()
  const stack = [candidateId]
  while (stack.length) {
    const current = stack.pop()!
    if (current === taskId) return true
    if (seen.has(current)) continue
    seen.add(current)
    const task = tasks.find(item => item.id === current)
    if (task) stack.push(...task.dependsOn)
  }
  return false
}

export interface ApronSummary {
  active: number
  risky: number
  free: number
  delayMinutesToday: number
  delayCountToday: number
}

export function apronSummary(state: KalkisState, nowMs: number): ApronSummary {
  const active = state.flights.filter(flight => flight.status === 'turnaround')
  const risky = active.filter(flight => scheduleOf(flight, state.delays, nowMs).risk !== 'onTime').length
  const occupied = new Set(active.map(flight => flight.standId))
  const dayDelays = state.delays.filter(item => item.recordedAt.slice(0, 10) === state.day)
  return {
    active: active.length,
    risky,
    free: state.stands.filter(stand => !occupied.has(stand.id)).length,
    delayMinutesToday: dayDelays.reduce((sum, item) => sum + item.minutes, 0),
    delayCountToday: dayDelays.length
  }
}

export const flightOf = (state: KalkisState, id: string | null | undefined) => state.flights.find(flight => flight.id === id)
export const standOf = (state: KalkisState, id: string) => state.stands.find(stand => stand.id === id)
export const crewOf = (state: KalkisState, id: string) => state.crews.find(crew => crew.id === id)
export const taskOf = (flight: Flight, id: string) => flight.tasks.find(task => task.id === id)

/** Aktif dönüşler için pozisyon → uçuş eşlemesi */
export function occupancy(state: KalkisState) {
  const map = new Map<string, Flight>()
  for (const flight of state.flights) if (flight.status === 'turnaround') map.set(flight.standId, flight)
  return map
}

export const addMinutes = (ms: number, minutes: number) => ms + minutes * MINUTE
export const minutesBetween = (fromMs: number, toMs: number) => Math.round((toMs - fromMs) / MINUTE)
