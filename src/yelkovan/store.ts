import { SCENARIO_DATE, createYelkovanSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { YelkovanState } from './types'

/** Kabuktaki "Demoyu sıfırla" bu anahtarı siler */
const KEY = 'ops-demo-yelkovan-v1'

/** Tohum sahne gününden bugüne kaydırılır: olay saatleri ve iş emri tarihleri güncel kalır */
export function cloneSeed(): YelkovanState {
  return shiftSeedDates(createYelkovanSeed(), shiftDays(SCENARIO_DATE))
}

export function loadYelkovanState(): YelkovanState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as YelkovanState
    return parsed?.turbines?.length && Array.isArray(parsed.workOrders) && Array.isArray(parsed.audit) ? parsed : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveYelkovanState(state: YelkovanState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışır */
  }
}

export function resetYelkovanState(): YelkovanState {
  const next = cloneSeed()
  saveYelkovanState(next)
  return next
}
