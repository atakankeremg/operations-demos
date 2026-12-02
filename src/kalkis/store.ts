import { SCENARIO_DATE, createKalkisSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { KalkisState } from './types'

const KEY = 'ops-demo-kalkis-v1'

/** Tohum senaryo gününden bugüne kaydırılır; saatler olduğu gibi kalır */
export function cloneSeed(): KalkisState {
  return shiftSeedDates(createKalkisSeed(), shiftDays(SCENARIO_DATE))
}

export function loadKalkisState(): KalkisState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as KalkisState
    return parsed?.flights?.length && parsed?.stands?.length && parsed?.day ? parsed : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveKalkisState(state: KalkisState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışır */
  }
}

export function resetKalkisState(): KalkisState {
  const next = cloneSeed()
  saveKalkisState(next)
  return next
}
