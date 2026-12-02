import { SCENARIO_DATE, createDebiSeed } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { DebiState } from './types'

const KEY = 'ops-demo-debi-v1'

/** Tohum senaryo gününden bugüne kaydırılır: bildirim saatleri güncel kalır */
export function cloneSeed(): DebiState {
  return shiftSeedDates(createDebiSeed(), shiftDays(SCENARIO_DATE))
}

export function loadDebiState(): DebiState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as DebiState
    return parsed?.pipes?.length && Array.isArray(parsed.leaks) && Array.isArray(parsed.repairs) && Array.isArray(parsed.readings)
      ? parsed
      : cloneSeed()
  } catch {
    return cloneSeed()
  }
}

export function saveDebiState(state: DebiState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama kapalı: demo bellekte çalışır */
  }
}

export function resetDebiState(): DebiState {
  const next = cloneSeed()
  saveDebiState(next)
  return next
}

/** Yerel saat damgası 'YYYY-MM-DDTHH:mm' — tohumla aynı biçim */
export function nowStamp(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const todayISO = () => nowStamp().slice(0, 10)

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
