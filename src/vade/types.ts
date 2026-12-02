export type Locale = 'TR' | 'EN'

/** Tahsilat aksiyonunun türü */
export type ActionKind = 'call' | 'email' | 'visit' | 'legal'

/** Ödeme sözünün yaşam döngüsü */
export type PromiseStatus = 'open' | 'kept' | 'broken'

/** Fatura itirazının durumu */
export type DisputeStatus = 'open' | 'resolved' | 'rejected'

export type Segment = 'key' | 'standard' | 'watch'

export interface Customer {
  id: string
  code: string
  name: string
  city: string
  segment: Segment
  /** Tanımlı kredi limiti (TRY) */
  creditLimit: number
  /** Sözleşmeli ödeme vadesi (gün) */
  termDays: number
  owner: string
  /** Limit dondurulduysa tahsilat kararıyla birlikte tutulur */
  frozen?: boolean
  frozenReason?: string
}

export interface Invoice {
  id: string
  number: string
  customerId: string
  /** Fatura tarihi — YYYY-MM-DD */
  issuedAt: string
  /** Vade tarihi — YYYY-MM-DD */
  dueAt: string
  amount: number
  /** Tahsil edilen tutar; kısmi tahsilat mümkündür */
  paid: number
  /** Kapandıysa kapanış tarihi */
  settledAt?: string
  /** Geçmiş faturalarda kaç gün gecikmeyle ödendiği; risk skoru bundan beslenir */
  paidLateDays?: number
}

export interface PaymentPromise {
  id: string
  customerId: string
  invoiceId: string
  /** Müşterinin taahhüt ettiği ödeme tarihi */
  promisedFor: string
  amount: number
  status: PromiseStatus
  createdAt: string
  createdBy: string
  note?: string
}

export interface Dispute {
  id: string
  invoiceId: string
  customerId: string
  reason: string
  detail: string
  openedAt: string
  status: DisputeStatus
  owner: string
  /** İtiraz edilen tutar; tamamı olmak zorunda değil */
  amount: number
}

export interface CollectionAction {
  id: string
  customerId: string
  invoiceId?: string
  kind: ActionKind
  note: string
  occurredAt: string
  actor: string
  /** Aksiyon bir ödeme sözüyle sonuçlandıysa */
  promiseId?: string
}

export interface LedgerEvent {
  id: string
  customerId: string
  type: 'invoice' | 'payment' | 'promise' | 'dispute' | 'action' | 'limit'
  title: string
  detail: string
  occurredAt: string
  actor: string
}

export interface VadeState {
  customers: Customer[]
  invoices: Invoice[]
  promises: PaymentPromise[]
  disputes: Dispute[]
  actions: CollectionAction[]
  ledger: LedgerEvent[]
  /** Son 12 ayın aylık satış cirosu (DSO paydası) — en eski → en yeni */
  monthlyRevenue: number[]
  lastUpdated: string
}
