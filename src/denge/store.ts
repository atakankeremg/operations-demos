import { seedDengeState } from './data'
import type { DengeState } from './types'

const KEY = 'ops-demo-denge-v3'
const clone = <T,>(value:T):T => JSON.parse(JSON.stringify(value))

export function loadDengeState():DengeState {
  try {
    const raw=localStorage.getItem(KEY)
    if (!raw) return clone(seedDengeState)
    const parsed=JSON.parse(raw) as DengeState
    return parsed?.flows?.length ? parsed : clone(seedDengeState)
  } catch { return clone(seedDengeState) }
}

export function saveDengeState(state:DengeState){ localStorage.setItem(KEY,JSON.stringify(state)) }
export function resetDengeState(){ const next=clone(seedDengeState);saveDengeState(next);return next }
