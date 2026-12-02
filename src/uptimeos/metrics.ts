/**
 * Türetilmiş göstergeler.
 *
 * Buradaki her sayı demo verisinden hesaplanır. Önceden kullanılabilirlik,
 * MTBF, MTTR ve maliyet eğilimi elle yazılmış sabitlerdi; veri değişse bile
 * aynı kalıyorlardı. Bir güvenilirlik demosunda göstergenin hangi kayıttan
 * geldiği okunabilmeli, bu yüzden hepsi kayıtlardan üretiliyor ve kayıt yoksa
 * uydurma değer yerine "—" dönüyor.
 */

import type { Asset, UptimeState, WorkOrder } from './types'

export const HOUR = 3_600_000
const DAY = 24 * HOUR

/** Kullanılabilirlik ve maliyet penceresi: son 24 saat */
export const WINDOW_HOURS = 24
/** MTBF/MTTR penceresi: son 90 gün */
export const RELIABILITY_DAYS = 90

/** İşçilik: saatlik teknisyen maliyeti (₺) */
export const LABOR_HOURLY = 1150

const ms = (value?: string) => (value ? new Date(value).getTime() : 0)

/** Bir ekipmanın şu an süren kesintisi (ms) */
export const liveDowntimeMs = (asset: Asset, now: number) =>
  asset.status === 'down' && asset.downtimeStarted ? Math.max(0, now - asset.downtimeStarted) : 0

/** Süren kesintinin o ana kadarki üretim kaybı (₺) */
export const liveDowntimeCost = (asset: Asset, now: number) =>
  (liveDowntimeMs(asset, now) / HOUR) * asset.hourlyCost

/**
 * Tesis kullanılabilirliği: pencere içinde ekipman × saat kapasitesinin
 * ne kadarının ayakta geçtiği. Kapanmış kesintiler iş emirlerinden,
 * süren kesinti canlı sayaçtan gelir.
 */
export function availability(state: UptimeState, now: number) {
  const windowStart = now - WINDOW_HOURS * HOUR
  const capacityMs = state.assets.length * WINDOW_HOURS * HOUR
  if (!capacityMs) return { ratio: 1, lostMs: 0, capacityMs: 0 }

  let lostMs = 0
  for (const asset of state.assets) lostMs += liveDowntimeMs(asset, now)
  for (const order of state.workOrders) {
    if (!order.completedAt || !order.startedAt) continue
    const end = ms(order.completedAt)
    if (end < windowStart) continue
    lostMs += Math.max(0, end - Math.max(ms(order.startedAt), windowStart))
  }

  return { ratio: Math.max(0, 1 - lostMs / capacityMs), lostMs, capacityMs }
}

/** Bugünün kesinti maliyeti: süren kesintiler + bugün kapanan kesintiler */
export function downtimeCostToday(state: UptimeState, now: number) {
  const dayStart = new Date(now).setHours(0, 0, 0, 0)
  let live = 0
  for (const asset of state.assets) live += liveDowntimeCost(asset, now)
  let closed = 0
  for (const order of state.workOrders) {
    if (!order.completedAt || ms(order.completedAt) < dayStart) continue
    closed += order.finalDowntimeCost || 0
  }
  return { live, closed, total: live + closed }
}

/**
 * MTBF — arızalar arası ortalama süre. Pencerede en az iki arıza kaydı
 * gerekir; tek arızadan ortalama çıkmaz, o durumda null döner.
 */
export function mtbfHours(state: UptimeState, assetId: string, now: number): number | null {
  const windowStart = now - RELIABILITY_DAYS * DAY
  const times = state.timeline
    .filter(event => event.assetId === assetId && event.type === 'failure' && ms(event.occurredAt) >= windowStart)
    .map(event => ms(event.occurredAt))
    .sort((a, b) => a - b)
  if (times.length < 2) return null
  const spans = times.slice(1).map((time, index) => time - times[index])
  return spans.reduce((sum, span) => sum + span, 0) / spans.length / HOUR
}

/** MTTR — tamamlanmış iş emirlerinde talepten kapanışa ortalama süre */
export function mttrMinutes(state: UptimeState, assetId: string): number | null {
  const spans = state.workOrders
    .filter(order => order.assetId === assetId && order.completedAt)
    .map(order => ms(order.completedAt) - ms(order.requestedAt))
    .filter(span => span > 0)
  if (!spans.length) return null
  return spans.reduce((sum, span) => sum + span, 0) / spans.length / 60_000
}

/** Bir ekipmanın bakım harcaması: işçilik + parça + dış hizmet */
export function maintenanceSpend(state: UptimeState, assetId: string) {
  return state.workOrders
    .filter(order => order.assetId === assetId)
    .reduce((sum, order) => {
      const parts = order.usedParts.reduce((acc, use) => acc + use.unitCostSnapshot * use.quantity, 0)
      return sum + order.laborCost + order.externalCost + parts
    }, 0)
}

/** İş emrinin o ana kadarki toplam maliyeti */
export function workOrderCost(order: WorkOrder) {
  const parts = order.usedParts.reduce((sum, use) => sum + use.unitCostSnapshot * use.quantity, 0)
  return { parts, labor: order.laborCost, external: order.externalCost, total: parts + order.laborCost + order.externalCost }
}

/**
 * Maliyet eğilimi. Geçmiş günler tohum verisindeki costHistory'den,
 * bugün canlı hesaptan gelir; grafik böylece demoda yapılan işe tepki verir.
 */
export function costSeries(state: UptimeState, now: number, days: number) {
  const history = state.costHistory || []
  const past = history.slice(-Math.max(0, days - 1))
  return [...past, Math.round(downtimeCostToday(state, now).total)]
}

/** İki dönem arasındaki yüzde değişim; payda yoksa null */
export function changeRatio(current: number, previous: number): number | null {
  if (!previous) return null
  return (current - previous) / previous
}
