import { SCENARIO_DATE, createVadeSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { VadeState } from './types'

const KEY = 'ops-demo-vade-v1'

/** Tohum senaryo gününden bugüne kaydırılır: yaşlandırma hep güncel kalır */
export function cloneSeed(): VadeState {
  return shiftSeedDates(createVadeSeed(), shiftDays(SCENARIO_DATE))
}

export function loadVadeState(): VadeState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as VadeState
    return parsed?.customers?.length && parsed?.invoices?.length ? parsed : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveVadeState(state: VadeState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışmaya devam eder */
  }
}

export function resetVadeState(): VadeState {
  const next = cloneSeed()
  saveVadeState(next)
  return next
}
