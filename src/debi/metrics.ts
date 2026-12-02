/**
 * Türetilmiş değerler — hepsi store'dan hesaplanır, hiçbiri ayrıca saklanmaz.
 * Böylece bir vana kapanınca ya da kayıt onarılınca şema, KPI'lar, bölge
 * kartları ve liste aynı kaynaktan anında güncellenir.
 */

import type { DebiState, Leak, LeakStatus, NetNode, Reading, Repair } from './types'

export const ACTIVE: LeakStatus[] = ['open', 'isolated', 'repairing']
export const isActive = (leak: Leak) => ACTIVE.includes(leak.status)

/** Kapalı vanadan sonrası beslenemez: depo kökünden yürüyerek erişilebilir düğümler */
export function reachableNodes(state: DebiState) {
  const open = state.pipes.filter(pipe => !state.closedValves.includes(pipe.id))
  const seen = new Set<string>(['rsv'])
  let grew = true
  while (grew) {
    grew = false
    for (const pipe of open) {
      if (seen.has(pipe.from) && !seen.has(pipe.to)) { seen.add(pipe.to); grew = true }
    }
  }
  return seen
}

export const districts = (state: DebiState) => state.nodes.filter(node => node.kind === 'district')

export const pipeOf = (state: DebiState, id: string) => state.pipes.find(pipe => pipe.id === id)!
export const nodeOf = (state: DebiState, id: string) => state.nodes.find(node => node.id === id)!
export const leakOf = (state: DebiState, id: string) => state.leaks.find(leak => leak.id === id)
export const repairOf = (state: DebiState, id: string) => state.repairs.find(repair => repair.id === id)
export const crewOf = (state: DebiState, id: string) => state.crews.find(crew => crew.id === id)

/** Hattın beslediği bölge (ayrım hatları için aşağı akıştaki bölgeler) */
export function zonesDownstream(state: DebiState, pipeId: string): NetNode[] {
  const start = pipeOf(state, pipeId).to
  const seen = new Set<string>([start])
  let grew = true
  while (grew) {
    grew = false
    for (const pipe of state.pipes) {
      if (seen.has(pipe.from) && !seen.has(pipe.to)) { seen.add(pipe.to); grew = true }
    }
  }
  return districts(state).filter(node => seen.has(node.id))
}

/** Hat şemada hangi renkte çizilir */
export function pipeVisual(state: DebiState, pipeId: string, reachable: Set<string>) {
  const pipe = pipeOf(state, pipeId)
  if (state.closedValves.includes(pipeId)) return 'closed' as const
  if (!reachable.has(pipe.to)) return 'dead' as const
  // İzlemedeki kayıt hattı kırmızıya boyamaz; yüksek ve kritik boyar
  if (state.leaks.some(leak => leak.pipeId === pipeId && isActive(leak) && leak.severity !== 'watch')) return 'leak' as const
  return 'normal' as const
}

/** Hatta su akıyor mu: kapalı değil ve depodan erişiliyor */
export const pipeFlowing = (state: DebiState, pipeId: string, reachable: Set<string>) =>
  !state.closedValves.includes(pipeId) && reachable.has(pipeOf(state, pipeId).to)

/** Bölgenin ölçümleri, eskiden yeniye */
export function zoneReadings(state: DebiState, zoneId: string): Reading[] {
  return state.readings.filter(reading => reading.zoneId === zoneId).sort((a, b) => a.at.localeCompare(b.at))
}

export const latestReading = (state: DebiState, zoneId: string) => zoneReadings(state, zoneId).at(-1)

/** Bölge basıncı: kesikse 0, değilse son ölçüm (ölçüm yoksa düğümün sabit değeri) */
export function zonePressure(state: DebiState, zone: NetNode, reachable: Set<string>) {
  if (!reachable.has(zone.id)) return 0
  return latestReading(state, zone.id)?.pressure ?? zone.pressure
}

export function networkTotals(state: DebiState) {
  const reachable = reachableNodes(state)
  const zones = districts(state)
  const fed = zones.filter(zone => reachable.has(zone.id))
  const cut = zones.filter(zone => !reachable.has(zone.id))
  const billed = fed.reduce((sum, zone) => sum + zone.demand, 0)
  const allDemand = zones.reduce((sum, zone) => sum + zone.demand, 0)
  // Arka plan kaybı: hiçbir kayıt açık değilken bile kalan, sayaç altı ve küçük sızıntılar
  const background = state.baseSupplied - allDemand
  // Su akan hatlardaki aktif kayıtlar; izole edilen hat kayba yazılmaz
  const activeLeaks = state.leaks.filter(leak => isActive(leak))
  const flowingLoss = activeLeaks
    .filter(leak => pipeFlowing(state, leak.pipeId, reachable))
    .reduce((sum, leak) => sum + leak.lossPerDay, 0)
  const loss = background + flowingLoss
  const supplied = billed + loss
  return {
    reachable, fed, cut, billed, supplied, loss, flowingLoss, background,
    rate: supplied ? (loss / supplied) * 100 : 0,
    openCount: activeLeaks.length,
    isolatedCount: state.closedValves.length,
    activeEstimate: activeLeaks.reduce((sum, leak) => sum + leak.lossPerDay, 0)
  }
}

export const leaksOnPipe = (state: DebiState, pipeId: string) =>
  state.leaks.filter(leak => leak.pipeId === pipeId).sort((a, b) => b.reportedAt.localeCompare(a.reportedAt))

/** Onarımın bağlı olduğu kayıt */
export const leakOfRepair = (state: DebiState, repair: Repair) => leakOf(state, repair.leakId)

export const nextRepairNumber = (state: DebiState) => {
  const max = state.repairs.reduce((top, repair) => Math.max(top, Number(repair.number.replace(/\D/g, '')) || 0), 2000)
  return `İE-${max + 1}`
}

/** Gün farkı: 0 bugün, 1 dün, -1 yarın */
export function daysAgo(stamp: string, now = new Date()) {
  const date = new Date(stamp)
  const start = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  return Math.round((start(now) - start(date)) / 86_400_000)
}
