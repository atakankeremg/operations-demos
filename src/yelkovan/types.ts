export type Locale = 'TR' | 'EN'

export type TurbineStatus = 'running' | 'curtailed' | 'fault' | 'maintenance'
export type EventKind = 'curtailment' | 'fault' | 'maintenance' | 'resume'
export type EventStatus = 'open' | 'closed'
export type WorkOrderStatus = 'planned' | 'inProgress' | 'done'

/** Denetim izindeki rol; etiket dile göre çözülür */
export type Actor = 'operator' | 'planner' | 'supervisor' | 'scada'

export interface Thresholds {
  /** Dişli kutusu yağ sıcaklığı alarm eşiği, °C */
  gearboxTemp: number
  /** Titreşim alarm eşiği, mm/s */
  vibration: number
}

export interface OperatorNote {
  id: string
  /** Yerel saat damgası: YYYY-MM-DDTHH:MM */
  at: string
  by: Actor
  text: string
  en?: string
}

export interface Turbine {
  id: string
  code: string
  /** Saha yerleşimindeki konum, yüzde (0–100) */
  x: number
  y: number
  /** Açık olaylardan ve süren iş emirlerinden türetilir; her işlemden sonra eşitlenir */
  status: TurbineStatus
  /** Nominal güç, kW */
  rated: number
  /** Ölçülen rüzgâr, m/s (canlı salınım bunun üstüne biner) */
  windSpeed: number
  nacelleDeg: number
  gearboxTemp: number
  vibration: number
  availability: number
  /** Devreye alma yılı */
  commissioned: number
  /** Kısıt altında izin verilen üretim, nominalin yüzdesi */
  curtailPercent: number
  thresholds: Thresholds
  notes: OperatorNote[]
}

export interface FarmEvent {
  id: string
  turbineId: string
  kind: EventKind
  status: EventStatus
  /** Yerel saat damgası: YYYY-MM-DDTHH:MM */
  startAt: string
  endAt?: string
  title: string
  detail: string
  /** Kayıp üretim, kWh */
  energyLoss: number
  /** Kayıp elle düzeltildiyse otomatik hesap üzerine yazılmaz */
  manualLoss?: boolean
  closeNote?: string
  /** Bakım olayı bir iş emrinden doğduysa; iş emri tamamlanınca olay kapanır */
  workOrderId?: string
  /** İngilizce arayüz için karşılık (yalnız tohum kayıtlarda) */
  en?: { title: string; detail: string }
}

export interface WorkOrder {
  id: string
  code: string
  turbineId: string
  status: WorkOrderStatus
  /** Planlanan gün: YYYY-MM-DD */
  plannedDate: string
  team: string
  task: string
  taskEn?: string
  startedAt?: string
  completedAt?: string
  durationHours?: number
  parts?: string
  note?: string
}

export interface AuditEntry {
  id: string
  at: string
  actor: Actor
  title: string
  detail: string
  turbineId?: string
  en?: { title: string; detail: string }
}

export interface YelkovanState {
  farmName: string
  gridLimit: number
  /** Beklenen kapasite faktörü; kayıp hesabında nominal güce çarpan */
  expectedCapacity: number
  turbines: Turbine[]
  events: FarmEvent[]
  workOrders: WorkOrder[]
  audit: AuditEntry[]
  /** Son 24 saatin saatlik üretimi, kW */
  output: number[]
  lastUpdated: string
}
