import { createUptimeSeed } from './data'
import type { UptimeState } from './types'

const KEY='ops-demo-uptimeos-v1'
const clone=<T,>(value:T):T=>JSON.parse(JSON.stringify(value))

export function loadUptimeState():UptimeState{
  try{
    const raw=localStorage.getItem(KEY)
    if(!raw)return createUptimeSeed()
    const parsed=JSON.parse(raw) as UptimeState
    return parsed?.assets?.length>=12&&parsed?.costHistory?.length?parsed:createUptimeSeed()
  }catch{return createUptimeSeed()}
}

export function saveUptimeState(state:UptimeState){localStorage.setItem(KEY,JSON.stringify(state))}
export function resetUptimeState(){const next=clone(createUptimeSeed());saveUptimeState(next);return next}
