import { seedState } from './data'
import { shiftDays, shiftSeedDates } from '../demo-kit/clock'
import type { MihenkState } from './types'

// v4: etki kaydındaki birleşik "dönem" metni iki ayrı tarihe bölündü,
// eski kayıtlar okunamaz
const storageKey = 'mihenk-calibration-demo-v4'

/** Senaryo tarihi — tohumdaki tüm tarihler buna göre yazıldı */
export const SCENARIO_DATE = '2026-08-14'

/** Demonun "bugün"ü: senaryo bugüne kaydırıldığı için gerçek bugündür */
export function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function cloneSeed(): MihenkState {
  // Tohum senaryo tarihinden bugüne kaydırılır: kayıtlar arası mesafe korunur,
  // demo her açılışta güncel görünür.
  return shiftSeedDates(structuredClone(seedState), shiftDays(SCENARIO_DATE))
}

export function loadState(): MihenkState {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as MihenkState
    if (!Array.isArray(parsed.equipment) || !Array.isArray(parsed.jobs)) return cloneSeed()
    return parsed
  } catch {
    return cloneSeed()
  }
}

export function saveState(state: MihenkState) {
  localStorage.setItem(storageKey, JSON.stringify(state))
}

export function resetState() {
  const fresh = cloneSeed()
  saveState(fresh)
  return fresh
}
