export type Locale = 'TR' | 'EN'

/** Onay kademesi — indirim yüzdesinden değil, kalan marjdan türetilir */
export type ApprovalLevel = 'rep' | 'manager' | 'director' | 'blocked'

export type QuoteStatus = 'draft' | 'pendingApproval' | 'approved' | 'won' | 'lost'

export interface Product {
  id: string
  code: string
  name: string
  family: string
  unit: string
  /** Liste fiyatı (TRY) */
  listPrice: number
  /** Birim maliyet — marj buradan hesaplanır, indirimden değil */
  unitCost: number
  /** Bu ürün için izin verilen en düşük marj (%) */
  floorMargin: number
}

export interface QuoteLine {
  id: string
  productId: string
  quantity: number
  /** Temsilcinin teklif ettiği birim fiyat */
  offeredPrice: number
}

export interface Approval {
  level: ApprovalLevel
  by: string
  at: string
  note?: string
}

export interface Quote {
  id: string
  number: string
  customer: string
  segment: 'key' | 'standard' | 'new'
  owner: string
  createdAt: string
  status: QuoteStatus
  lines: QuoteLine[]
  /** Nakliye ve kurulum gibi doğrudan maliyetler — marjı düşürür */
  freightCost: number
  approvals: Approval[]
  /** Kazanıldıysa/kaybedildiyse */
  closedAt?: string
  lostReason?: string
}

export interface LedgerEntry {
  id: string
  quoteId: string
  type: 'created' | 'priced' | 'approval' | 'won' | 'lost' | 'blocked'
  title: string
  detail: string
  occurredAt: string
  actor: string
  /** İngilizce arayüzde gösterilecek karşılık (tohum kayıtlar için) */
  en?: { title: string; detail?: string }
}

export interface MarjState {
  products: Product[]
  quotes: Quote[]
  ledger: LedgerEntry[]
  lastUpdated: string
}
