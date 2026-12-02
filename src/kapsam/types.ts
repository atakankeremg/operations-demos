export type ProjectPhase = 'Planlama' | 'Tedarik' | 'Mobilizasyon' | 'Uygulama' | 'Kapanış' | 'Tamamlandı'
export type ProjectHealth = 'Normal' | 'Dikkat' | 'Kritik' | 'Askıda'
export type Currency = 'TRY' | 'USD' | 'EUR'

export interface ProjectMember {
  id: string
  name: string
  title: string
  role: string
  initials: string
}

export interface ProjectDocument {
  id: string
  name: string
  category: string
  revision: string
  updatedAt: string
}

export interface Project {
  id: string
  code: string
  name: string
  type: string
  city: string
  district: string
  coordinates: { x: number; y: number }
  plannedStart: string
  plannedEnd: string
  actualStart?: string
  actualEnd?: string
  budget: number
  currency: Currency
  phase: ProjectPhase
  health: ProjectHealth
  physicalProgress: number
  costProgress: number
  manager: string
  contractor: string
  subcontractors: string[]
  description: string
  openRequests: number
  openOrders: number
  openRisks: number
  discoveries: number
  team: ProjectMember[]
  documents: ProjectDocument[]
}

export interface ProjectFormValues {
  code: string
  name: string
  type: string
  city: string
  district: string
  plannedDates: [unknown, unknown]
  actualDates?: [unknown, unknown]
  budget: number
  currency: Currency
  phase: ProjectPhase
  health: ProjectHealth
  physicalProgress: number
  costProgress: number
  manager: string
  contractor: string
  description: string
}

export type EstimateStatus = 'Taslak' | 'Kontrolde' | 'Onaylı'
export type EstimateNodeKind = 'group' | 'item'
export type ProcurementState = 'Planlanmadı' | 'Talep açıldı' | 'Teklif toplandı' | 'Siparişe bağlandı'

export interface EstimateNode {
  id: string
  parentId: string | null
  kind: EstimateNodeKind
  code: string
  name: string
  description?: string
  unit?: string
  quantity?: number
  unitPrice?: number
  subcontractor?: string
  progress?: number
  procurementState?: ProcurementState
}

export interface Estimate {
  id: string
  projectId: string
  code: string
  name: string
  revision: number
  status: EstimateStatus
  updatedAt: string
  preparedBy: string
  estimateType?: 'Uygulama Keşfi' | 'Teklif Keşfi' | 'Kontrol Keşfi'
  basisDate?: string
  validUntil?: string
  currency?: Currency
  approvedBy?: string
  contingencyRate?: number
  description?: string
  nodes: EstimateNode[]
}

export interface EstimateNodeFormValues extends Omit<EstimateNode, 'id'> {
  id?: string
}

export type RequisitionStatus = 'Taslak' | 'Teklif Bekliyor' | 'Karar Bekliyor' | 'Siparişe Dönüştü'
export type Priority = 'Normal' | 'Yüksek' | 'Kritik'

export interface RequisitionLine {
  id: string
  estimateNodeId?: string
  code: string
  description: string
  quantity: number
  unit: string
  neededDate: string
  technicalNote?: string
}

export interface Requisition {
  id: string
  projectId: string
  code: string
  title: string
  department: string
  requester: string
  priority: Priority
  status: RequisitionStatus
  requestDate: string
  neededDate: string
  costCenter: string
  deliveryLocation: string
  description: string
  lines: RequisitionLine[]
}

export interface SupplierOfferLine {
  requisitionLineId: string
  unitPrice: number
  offeredQuantity: number
  leadDays: number
  technicalStatus: 'Uygun' | 'Koşullu' | 'Uygun Değil'
}

export interface SupplierOffer {
  id: string
  requisitionId: string
  supplier: string
  offerNo: string
  currency: Currency
  paymentTerm: string
  validityDate: string
  deliveryTerm: string
  score: number
  lines: SupplierOfferLine[]
}

export interface PurchaseOrderLine {
  id: string
  requisitionLineId: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  amount: number
}

export interface PurchaseOrder {
  id: string
  projectId: string
  requisitionId: string
  code: string
  supplier: string
  currency: Currency
  orderDate: string
  deliveryDate: string
  status: 'Onay Bekliyor' | 'Tedarikçiye İletildi' | 'Kısmi Teslim' | 'Tamamlandı'
  total: number
  decisionNote: string
  lines: PurchaseOrderLine[]
}

export type FieldRecordStatus = 'Taslak' | 'Kontrolde' | 'Onaylandı'
export type WeatherCondition = 'Açık' | 'Parçalı Bulutlu' | 'Yağmurlu' | 'Rüzgarlı'

export interface FieldProgressRecord {
  id: string
  projectId: string
  code: string
  date: string
  shift: 'Gündüz' | 'Gece'
  zone: string
  discipline: string
  workItem: string
  estimateNodeId?: string
  subcontractor: string
  plannedQuantity: number
  actualQuantity: number
  cumulativeQuantity: number
  totalQuantity: number
  unit: string
  manpower: number
  equipmentHours: number
  weather: WeatherCondition
  lostHours: number
  delayReason?: string
  note: string
  documentRef?: string
  status: FieldRecordStatus
  createdBy: string
}
