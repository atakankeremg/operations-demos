import { SCENARIO_DATE, createRafSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { RafState } from './types'

const KEY = 'ops-demo-raf-v1'

/** Tohum senaryo gününden bugüne kaydırılır: terminler hep güncel kalır */
export function cloneSeed(): RafState {
  return shiftSeedDates(createRafSeed(), shiftDays(SCENARIO_DATE))
}

export function loadRafState(): RafState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as RafState
    return parsed?.skus?.length && parsed?.tasks?.length ? parsed : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveRafState(state: RafState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışır */
  }
}

export function resetRafState(): RafState {
  const next = cloneSeed()
  saveRafState(next)
  return next
}
