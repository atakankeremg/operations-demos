export type Locale = 'TR' | 'EN'

/** İki dilli metin: arayüz dili değişince veri de değişir */
export interface Bilingual {
  TR: string
  EN: string
}

export type AircraftType = 'A320' | 'A321' | 'B738' | 'E190'

export type ServiceKind =
  | 'deboard' | 'clean' | 'catering' | 'fuel' | 'cargo' | 'board'
  | 'deice' | 'water' | 'lavatory' | 'custom'

/** Görevin kayıtlı durumu; `planned` olanlar saatle kendiliğinden ilerler */
export type TaskStatus = 'planned' | 'running' | 'done'

/** Çizelgede gösterilen türetilmiş durum */
export type TaskState = 'done' | 'active' | 'waiting' | 'late'

export type DelayReason = 'crew' | 'equipment' | 'weather' | 'passenger' | 'baggage' | 'atc'

export type FlightStatus = 'turnaround' | 'departed' | 'cancelled'

export type Risk = 'onTime' | 'atRisk' | 'delayed'

export type Actor = 'supervisor' | 'coordinator'

export interface Crew {
  id: string
  name: Bilingual
}

export interface ServiceTask {
  id: string
  kind: ServiceKind
  label: Bilingual
  /** Bitişini beklediği görevler (id) */
  dependsOn: string[]
  /** Bağımlılığı yoksa park anından itibaren başlangıç (dk) */
  offset: number
  duration: number
  crewId: string
  status: TaskStatus
  /** Park anından dakika; manuel başlat/tamamla ile yazılır */
  actualStart?: number
  actualEnd?: number
}

export interface Stand {
  id: string
  code: string
  apron: string
}

export interface Flight {
  id: string
  flightNo: string
  aircraft: AircraftType
  route: string
  standId: string
  /** Park anı, 'YYYY-MM-DDTHH:mm' */
  onBlocks: string
  /** Planlı yer süresi, dakika; STD = park anı + bu süre */
  plannedGround: number
  /** Sorumlu yer hizmetleri ekibi */
  crewId: string
  status: FlightStatus
  /** Kalkmışsa: park anından dakika */
  offBlocksMinute?: number
  tasks: ServiceTask[]
}

export interface DelayRecord {
  id: string
  flightId: string
  taskId: string
  minutes: number
  reason: DelayReason
  note: Bilingual
  /** Kayıt saati (ISO) */
  recordedAt: string
  by: Actor
}

export interface AuditEntry {
  id: string
  at: string
  actor: Actor
  title: Bilingual
  detail: Bilingual
  flightId?: string
}

export interface KalkisState {
  airport: Bilingual
  /** Senaryo günü — simülasyon saati bu güne bağlanır */
  day: string
  /** Simülasyon saatine eklenen dakika; her işlemde kaydedilir */
  clockOffset: number
  stands: Stand[]
  crews: Crew[]
  flights: Flight[]
  delays: DelayRecord[]
  audit: AuditEntry[]
  activeFlightId: string | null
  lastUpdated: string
}
