export type Locale = 'TR' | 'EN'
export type AssetStatus = 'running' | 'warning' | 'down' | 'maintenance' | 'offline' | 'unknown'
export type Criticality = 'low' | 'medium' | 'high' | 'critical'
export type WorkOrderStatus = 'open' | 'assigned' | 'inProgress' | 'waitingForPart' | 'completed'

export interface Asset {
  id:string
  code:string
  name:string
  model:string
  manufacturer:string
  category:string
  facility:string
  zone:string
  status:AssetStatus
  criticality:Criticality
  health:number
  hourlyCost:number
  ratedPower:number
  temperature:number
  vibration:number
  rpm:number
  energy:number
  serialNumber:string
  installationDate:string
  downtimeStarted?:number
  position:{x:number;y:number}
}

export interface PartUsage { partId:string; quantity:number; unitCostSnapshot:number; usedAt:string }

export interface WorkOrder {
  id:string
  number:string
  assetId:string
  title:string
  description:string
  priority:Criticality
  status:WorkOrderStatus
  technician:string
  requestedAt:string
  startedAt?:string
  completedAt?:string
  estimatedMinutes:number
  actualMinutes?:number
  requiredPartId?:string
  usedParts:PartUsage[]
  laborCost:number
  externalCost:number
  rootCause?:string
  resolution?:string
  finalDowntimeCost?:number
}

export interface SparePart {
  id:string
  sku:string
  name:string
  manufacturer:string
  unitCost:number
  onHand:number
  reserved:number
  minStock:number
  leadTimeDays:number
  location:string
}

export interface FailureReport {
  id:string
  assetId:string
  severity:Criticality
  symptom:string
  title:string
  description:string
  observedAt:string
  reportedBy:string
  status:'open'|'acknowledged'|'resolved'
}

export interface TimelineEvent {
  id:string
  assetId:string
  type:'status'|'failure'|'workOrder'|'assignment'|'maintenance'|'part'|'sensor'|'note'
  title:string
  description:string
  occurredAt:string
  actor:string
}

export interface UptimeState {
  /** Gecmis gunlerin gunluk kesinti maliyeti (en eski -> en yeni, TRY) */
  costHistory:number[]
  assets:Asset[]
  workOrders:WorkOrder[]
  parts:SparePart[]
  failures:FailureReport[]
  timeline:TimelineEvent[]
  lastUpdated:string
}
