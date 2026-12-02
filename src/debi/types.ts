export type Locale = 'TR' | 'EN'
export type NodeKind = 'reservoir' | 'pump' | 'junction' | 'district'

/** İki dilli metin: arayüz dili değişince veri de değişir */
export interface Bilingual {
  TR: string
  EN: string
}

export interface NetNode {
  id: string
  /** Mahalle adları her iki dilde aynı; tesis adları çevrilir */
  label: Bilingual
  kind: NodeKind
  x: number
  y: number
  /** Tesis düğümleri için sabit basınç, bar (bölgelerde son ölçüm kullanılır) */
  pressure: number
  /** Günlük tüketim, m³ (yalnızca bölgeler) */
  demand: number
  households?: number
  /** Bölge hedef basıncı, bar */
  targetPressure?: number
  /** Düşük basınç eşiği, bar: son ölçüm bunun altına inince uyarı */
  minPressure?: number
}

export interface Pipe {
  id: string
  from: string
  to: string
  /** Çap, mm */
  diameter: number
  /** Debi, m³/sa */
  flow: number
  /** Vana ile kapatılabilir mi */
  valve: boolean
  material: Bilingual
  laidYear: number
}

export type Severity = 'watch' | 'high' | 'critical'
export type LeakStatus = 'open' | 'isolated' | 'repairing' | 'repaired'
export type LeakSource = 'nightFlow' | 'field' | 'pressure' | 'complaint'

export interface Leak {
  id: string
  pipeId: string
  /** Bildirim zamanı, yerel 'YYYY-MM-DDTHH:mm' */
  reportedAt: string
  severity: Severity
  status: LeakStatus
  source: LeakSource
  title: Bilingual
  note: Bilingual
  /** Ölçülen gece debisi, m³/sa */
  nightFlow: number
  /** Tahmini kayıp, m³/gün */
  lossPerDay: number
  isolatedAt?: string
  repairedAt?: string
  /** Onarım kapanışında girilen gerçekleşen kayıp, m³/gün */
  actualLoss?: number
  repairNote?: string
  repairId?: string
}

export type RepairStatus = 'planned' | 'onsite' | 'done'

export interface Repair {
  id: string
  /** İş emri numarası */
  number: string
  leakId: string
  pipeId: string
  crewId: string
  /** Planlanan tarih 'YYYY-MM-DD' */
  plannedDate: string
  status: RepairStatus
  createdAt: string
  onsiteAt?: string
  doneAt?: string
}

export interface Crew {
  id: string
  name: Bilingual
}

export interface Reading {
  id: string
  zoneId: string
  at: string
  /** bar */
  pressure: number
  /** m³/sa */
  nightFlow: number
}

export type AuditKind = 'valve' | 'leak' | 'repair' | 'reading' | 'zone'

export interface AuditEntry {
  id: string
  at: string
  /** Rol adı: Operatör, Vardiya amiri, Saha ekibi */
  actor: Bilingual
  kind: AuditKind
  title: Bilingual
  detail?: Bilingual
  pipeId?: string
  leakId?: string
}

export interface DebiState {
  networkName: Bilingual
  /** Kayıpsız ve kesintisiz günde şebekeye verilen su, m³/gün */
  baseSupplied: number
  nodes: NetNode[]
  pipes: Pipe[]
  crews: Crew[]
  leaks: Leak[]
  repairs: Repair[]
  readings: Reading[]
  closedValves: string[]
  audit: AuditEntry[]
  lastUpdated: string
}
