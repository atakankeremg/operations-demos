import { SCENARIO_DATE, createMarjSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { MarjState } from './types'

const KEY = 'ops-demo-marj-v1'

/** Tohum senaryo gününden bugüne kaydırılır: teklif yaşları güncel kalır */
export function cloneSeed(): MarjState {
  return shiftSeedDates(createMarjSeed(), shiftDays(SCENARIO_DATE))
}

export function loadMarjState(): MarjState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as MarjState
    return parsed?.products?.length && parsed?.quotes?.length ? parsed : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveMarjState(state: MarjState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışır */
  }
}

export function resetMarjState(): MarjState {
  const next = cloneSeed()
  saveMarjState(next)
  return next
}
