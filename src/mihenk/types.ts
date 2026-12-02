export type Locale = 'TR' | 'EN'
export type EquipmentStatus = 'active' | 'due' | 'quarantine' | 'inactive'
export type JobStatus = 'waiting' | 'conditioning' | 'measurement' | 'review' | 'approved'
export type CalibrationResult = 'pending' | 'pass' | 'conditional' | 'fail'

export interface Equipment {
  id: string
  assetNo: string
  name: string
  category: string
  manufacturer: string
  model: string
  serialNo: string
  range: string
  resolution: string
  tolerance: number
  unit: string
  facility: string
  department: string
  owner: string
  criticality: 'A' | 'B' | 'C'
  intervalMonths: number
  lastCalibration: string
  nextCalibration: string
  status: EquipmentStatus
}

export interface MeasurementPoint {
  id: string
  nominal: number
  reference: number
  reading: number
  uncertainty: number
  unit: string
}

export interface CalibrationJob {
  id: string
  workOrderNo: string
  equipmentId: string
  receivedAt: string
  dueAt: string
  priority: 'normal' | 'high' | 'critical'
  status: JobStatus
  procedure: string
  procedureRevision: string
  technician: string
  reviewer: string
  referenceStandardIds: string[]
  environment: { temperature: number; humidity: number }
  notes: string
  measurements: MeasurementPoint[]
  result: CalibrationResult
}

export interface ReferenceStandard {
  id: string
  assetNo: string
  name: string
  certificateNo: string
  validUntil: string
  scope: string
  status: 'valid' | 'expiring' | 'expired'
}

export interface ImpactRecord {
  id: string
  jobId: string
  equipmentId: string
  openedAt: string
  /* Dönem iki ayrı tarih olarak tutulur: demo saati (demo-kit/clock) yalnız
     'YYYY-MM-DD' dizelerini kaydırır, birleştirilmiş metni yakalayamaz. */
  affectedFrom: string
  affectedTo: string
  risk: 'medium' | 'high' | 'critical'
  affectedLots: number
  owner: string
  status: 'open' | 'assessment' | 'closed'
  reviewedLots?: number
  rootCause?: string
  disposition?: string
  actionNote?: string
}

export interface Certificate {
  id: string
  jobId: string
  equipmentId: string
  number: string
  issuedAt: string
  revision: number
}

export interface MihenkState {
  equipment: Equipment[]
  jobs: CalibrationJob[]
  standards: ReferenceStandard[]
  impacts: ImpactRecord[]
  certificates: Certificate[]
}
