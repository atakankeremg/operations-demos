import { powerAt } from './data'
import type { EventKind, FarmEvent, Turbine, TurbineStatus, WorkOrder, YelkovanState } from './types'

export { powerAt }

/* ------------------------------------------------------------------ zaman */

const pad = (value: number) => String(value).padStart(2, '0')

/** Yerel saat damgası, dakika çözünürlüklü: YYYY-MM-DDTHH:MM (tohumla aynı biçim) */
export const stamp = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`

export const todayISO = () => stamp().slice(0, 10)

export const parse = (iso: string) => new Date(iso).getTime()

export const hoursBetween = (from: string, to: string | number) =>
  Math.max(0, ((typeof to === 'number' ? to : parse(to)) - parse(from)) / 3_600_000)

/** Olayın süresi: kapalıysa bitişine, açıksa şimdiye kadar */
export const eventHours = (event: FarmEvent, now = Date.now()) =>
  event.kind === 'resume' ? 0 : hoursBetween(event.startAt, event.endAt ?? now)

export const isToday = (iso: string) => iso.slice(0, 10) === todayISO()

export const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

/* ------------------------------------------------------------------ kayıp */

/**
 * Kayıp üretim tahmini: nominal güç × saat × beklenen kapasite.
 * Kısıtta yalnız kesilen pay kayıptır; devreye alma kayıp yaratmaz.
 */
export function estimateLoss(turbine: Turbine, kind: EventKind, hours: number, capacity: number, curtailPercent = turbine.curtailPercent) {
  if (kind === 'resume' || hours <= 0) return 0
  const base = turbine.rated * hours * capacity
  const share = kind === 'curtailment' ? 1 - Math.min(100, Math.max(0, curtailPercent)) / 100 : 1
  return Math.round(base * share)
}

/* ------------------------------------------------------------------ durum */

const RANK: Record<TurbineStatus, number> = { running: 0, curtailed: 1, maintenance: 2, fault: 3 }

/** Türbin durumu açık olaylardan ve süren iş emirlerinden türer; en ağır olan kazanır */
export function deriveStatus(turbineId: string, events: FarmEvent[], workOrders: WorkOrder[]): TurbineStatus {
  let status: TurbineStatus = 'running'
  const lift = (candidate: TurbineStatus) => { if (RANK[candidate] > RANK[status]) status = candidate }
  for (const event of events) {
    if (event.turbineId !== turbineId || event.status !== 'open') continue
    if (event.kind === 'fault') lift('fault')
    else if (event.kind === 'maintenance') lift('maintenance')
    else if (event.kind === 'curtailment') lift('curtailed')
  }
  for (const order of workOrders) {
    if (order.turbineId === turbineId && order.status === 'inProgress') lift('maintenance')
  }
  return status
}

/** Her işlemden sonra çağrılır: türbin durumu kayıtlarla eşitlenir */
export function syncTurbine(state: YelkovanState, turbineId: string) {
  const turbine = state.turbines.find(item => item.id === turbineId)
  if (!turbine) return
  turbine.status = deriveStatus(turbineId, state.events, state.workOrders)
  if (turbine.status !== 'curtailed') turbine.curtailPercent = 100
}

export const turbineOf = (state: YelkovanState, id: string) => state.turbines.find(item => item.id === id)
export const eventOf = (state: YelkovanState, id: string) => state.events.find(item => item.id === id)
export const orderOf = (state: YelkovanState, id: string) => state.workOrders.find(item => item.id === id)

/* ---------------------------------------------------------------- canlılık */

export interface LiveTurbine extends Turbine {
  power: number
  rotorRpm: number
  /** Eşik üstü telemetri sayısı */
  alarms: number
}

/** Rüzgâr nabızla hafifçe salınır; güç ve rotor devri durumdan türer. Kopya döner, kayıt bozulmaz. */
export function liveTurbines(state: YelkovanState, tick: number): LiveTurbine[] {
  const wave = Math.sin(tick / 2.1) * 0.55
  return state.turbines.map(item => {
    const wind = Math.max(0, item.windSpeed + wave + Math.sin(tick / 1.3 + item.x) * 0.22)
    const stopped = item.status === 'fault' || item.status === 'maintenance'
    const full = powerAt(wind, item.rated)
    const power = stopped ? 0 : item.status === 'curtailed' ? Math.min(full, Math.round(item.rated * (item.curtailPercent / 100))) : full
    const alarms = (item.gearboxTemp > item.thresholds.gearboxTemp ? 1 : 0) + (item.vibration > item.thresholds.vibration ? 1 : 0)
    return { ...item, windSpeed: wind, power, rotorRpm: stopped ? 0 : Math.min(14.2, 4.6 + wind * 0.78), alarms }
  })
}

export interface FleetTotals {
  power: number
  rated: number
  factor: number
  wind: number
  /** Bugünkü kayıp: bugün başlayan ya da hâlâ açık olayların toplamı, kWh */
  loss: number
  lossEvents: number
  produced: number
  /** Zaman temelli kullanılabilirlik: arıza ve bakımda geçen saatlerin bugünkü paya oranı */
  availability: number
  running: number
}

export function fleetTotals(live: LiveTurbine[], state: YelkovanState, now = Date.now()): FleetTotals {
  const power = live.reduce((sum, item) => sum + item.power, 0)
  const rated = live.reduce((sum, item) => sum + item.rated, 0)
  const wind = live.reduce((sum, item) => sum + item.windSpeed, 0) / Math.max(1, live.length)
  const todays = state.events.filter(item => item.kind !== 'resume' && (item.status === 'open' || isToday(item.startAt)))
  const loss = todays.reduce((sum, item) => sum + item.energyLoss, 0)
  const produced = state.output.reduce((sum, item) => sum + item, 0)
  const dayStart = new Date(now).setHours(0, 0, 0, 0)
  const elapsed = Math.max(1, (now - dayStart) / 3_600_000)
  const downtime = state.events
    .filter(item => (item.kind === 'fault' || item.kind === 'maintenance') && (item.status === 'open' || parse(item.endAt ?? item.startAt) >= dayStart))
    .reduce((sum, item) => sum + Math.min(elapsed, hoursBetween(item.startAt.slice(0, 10) === todayISO() ? item.startAt : stamp(new Date(dayStart)), item.endAt ?? now)), 0)
  const availability = Math.max(0, 100 - (downtime / (live.length * elapsed)) * 100)
  return { power, rated, factor: rated ? (power / rated) * 100 : 0, wind, loss, lossEvents: todays.filter(item => item.energyLoss > 0).length, produced, availability, running: live.filter(item => item.status === 'running').length }
}

/** Türbinin bugünkü kaybı */
export const turbineLoss = (state: YelkovanState, turbineId: string) =>
  state.events.filter(item => item.turbineId === turbineId && item.kind !== 'resume' && (item.status === 'open' || isToday(item.startAt))).reduce((sum, item) => sum + item.energyLoss, 0)

/** Yeni iş emri numarası: en büyük mevcut numaranın bir fazlası */
export function nextWorkOrderCode(state: YelkovanState) {
  const max = state.workOrders.reduce((best, item) => Math.max(best, Number(item.code.replace(/\D/g, '')) || 0), 2040)
  return `İE-${max + 1}`
}
