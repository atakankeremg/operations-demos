/**
 * Vade — türetilmiş göstergeler.
 *
 * Buradaki hiçbir sayı elle yazılmaz. Risk skoru bile bileşenlerine ayrılmış
 * hâlde döner, çünkü tahsilat ekibinin "bu müşteri neden riskli?" sorusuna
 * cevap verebilmesi gerekir; gerekçesi görünmeyen skor kararı desteklemez.
 */

import type { Customer, Dispute, Invoice, PaymentPromise, VadeState } from './types'

const DAY = 86_400_000

export const todayISO = () => {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const startOfDay = (value: string | number) => new Date(value).setHours(0, 0, 0, 0)

/** İki tarih arasındaki tam gün farkı */
export const daysBetween = (from: string, to: string = todayISO()) =>
  Math.round((startOfDay(to) - startOfDay(from)) / DAY)

/** Faturanın kalan bakiyesi */
export const openAmount = (invoice: Invoice) => Math.max(0, invoice.amount - invoice.paid)

/** Kapanmamış fatura mı? */
export const isOpen = (invoice: Invoice) => openAmount(invoice) > 0

/** Vadesi geçen gün sayısı; henüz geçmediyse 0 */
export const daysOverdue = (invoice: Invoice, today = todayISO()) =>
  isOpen(invoice) ? Math.max(0, daysBetween(invoice.dueAt, today)) : 0

/* ----------------------------------------------------------- yaşlandırma */

export const AGING_BUCKETS = [
  { key: 'current', min: -9999, max: 0 },
  { key: 'd1_30', min: 1, max: 30 },
  { key: 'd31_60', min: 31, max: 60 },
  { key: 'd61_90', min: 61, max: 90 },
  { key: 'd90plus', min: 91, max: 99_999 }
] as const

export type BucketKey = (typeof AGING_BUCKETS)[number]['key']

/** Faturanın hangi yaşlandırma kovasına düştüğü */
export function bucketOf(invoice: Invoice, today = todayISO()): BucketKey {
  const overdue = daysBetween(invoice.dueAt, today)
  if (overdue <= 0) return 'current'
  const match = AGING_BUCKETS.find(bucket => overdue >= bucket.min && overdue <= bucket.max)
  return (match?.key || 'd90plus') as BucketKey
}

/** Tüm açık faturaların kova bazında toplamı */
export function aging(state: VadeState, customerId?: string, today = todayISO()) {
  const totals: Record<BucketKey, number> = { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90plus: 0 }
  for (const invoice of state.invoices) {
    if (!isOpen(invoice)) continue
    if (customerId && invoice.customerId !== customerId) continue
    totals[bucketOf(invoice, today)] += openAmount(invoice)
  }
  return totals
}

/** Bir müşterinin açık bakiyesi */
export const openBalance = (state: VadeState, customerId: string) =>
  state.invoices.filter(invoice => invoice.customerId === customerId).reduce((sum, invoice) => sum + openAmount(invoice), 0)

/** Vadesi geçen bakiye */
export const overdueBalance = (state: VadeState, customerId?: string, today = todayISO()) =>
  state.invoices
    .filter(invoice => (!customerId || invoice.customerId === customerId) && daysOverdue(invoice, today) > 0)
    .reduce((sum, invoice) => sum + openAmount(invoice), 0)

/** Toplam alacak */
export const totalReceivables = (state: VadeState) =>
  state.invoices.reduce((sum, invoice) => sum + openAmount(invoice), 0)

/* ------------------------------------------------------------------- DSO */

/**
 * Ortalama tahsilat süresi.
 * Yöntem: (toplam alacak / son 3 ayın cirosu) × 90 gün.
 * Basit yöntem bilerek seçildi; ekranda da yöntem yazılı, çünkü DSO'nun
 * hangi yöntemle hesaplandığı belirtilmeden paylaşılması yanıltıcıdır.
 */
export function dso(state: VadeState) {
  const window = state.monthlyRevenue.slice(-3)
  const revenue = window.reduce((sum, value) => sum + value, 0)
  if (!revenue) return null
  return (totalReceivables(state) / revenue) * 90
}

/** Sözleşme vadelerinin ciro ağırlıklı ortalaması — DSO'nun kıyas çizgisi */
export function averageTerm(state: VadeState) {
  const open = state.invoices.filter(isOpen)
  const total = open.reduce((sum, invoice) => sum + openAmount(invoice), 0)
  if (!total) return null
  return open.reduce((sum, invoice) => {
    const customer = state.customers.find(item => item.id === invoice.customerId)
    return sum + (customer?.termDays || 0) * openAmount(invoice)
  }, 0) / total
}

/* ------------------------------------------------------------ ödeme sözü */

export function promiseStats(state: VadeState, customerId?: string) {
  const list = state.promises.filter(item => !customerId || item.customerId === customerId)
  const kept = list.filter(item => item.status === 'kept').length
  const broken = list.filter(item => item.status === 'broken').length
  const open = list.filter(item => item.status === 'open').length
  const closed = kept + broken
  return { kept, broken, open, total: list.length, keptRatio: closed ? kept / closed : null }
}

/** Taahhüt tarihi geçmiş ama hâlâ açık sözler — otomatik "kırıldı" adayı */
export const lapsedPromises = (state: VadeState, today = todayISO()) =>
  state.promises.filter(item => item.status === 'open' && daysBetween(item.promisedFor, today) > 0)

/* ---------------------------------------------------------- risk skoru */

export interface RiskComponent { key: string; points: number; max: number; basis: string }

/**
 * 0–100 arası risk skoru. Dört bileşenden oluşur ve her biri hangi kayda
 * dayandığını söyler. Skorun kendisinden çok gerekçesi işe yarar.
 */
export function riskScore(state: VadeState, customer: Customer, today = todayISO(), locale: 'TR' | 'EN' = 'TR') {
  const en = locale === 'EN'
  const invoices = state.invoices.filter(invoice => invoice.customerId === customer.id)
  const settled = invoices.filter(invoice => invoice.settledAt && invoice.paidLateDays !== undefined)
  const promises = promiseStats(state, customer.id)
  const disputes = state.disputes.filter(item => item.customerId === customer.id && item.status === 'open')

  // 1) Geçmiş ödeme davranışı: kapanmış faturalarda ortalama gecikme
  const avgLate = settled.length ? settled.reduce((sum, invoice) => sum + (invoice.paidLateDays || 0), 0) / settled.length : null
  const latePoints = avgLate === null ? 0 : Math.min(30, (avgLate / 20) * 30)

  // 2) Söz tutma: kırılan taahhüt oranı
  const brokenRatio = promises.kept + promises.broken ? promises.broken / (promises.kept + promises.broken) : 0
  const promisePoints = brokenRatio * 25

  // 3) En eski geciken faturanın yaşı
  const oldest = invoices.reduce((max, invoice) => Math.max(max, daysOverdue(invoice, today)), 0)
  const agePoints = Math.min(25, (oldest / 90) * 25)

  // 4) Limit kullanımı
  const balance = openBalance(state, customer.id)
  const utilisation = customer.creditLimit ? balance / customer.creditLimit : 0
  const limitPoints = Math.min(20, Math.max(0, utilisation - 0.5) * 40)

  const components: RiskComponent[] = [
    {
      key: 'late', points: latePoints, max: 30,
      basis: avgLate === null
        ? (en ? 'no settled invoices' : 'kapanmış fatura yok')
        : (en ? `${avgLate.toFixed(0)} days late on average` : `ortalama ${avgLate.toFixed(0)} gün gecikme`)
    },
    {
      key: 'promise', points: promisePoints, max: 25,
      basis: promises.broken
        ? (en ? `${promises.broken} broken ${promises.broken === 1 ? 'promise' : 'promises'}` : `${promises.broken} kırılan taahhüt`)
        : (en ? 'no broken promises' : 'kırılan taahhüt yok')
    },
    {
      key: 'age', points: agePoints, max: 25,
      basis: oldest
        ? (en ? `oldest overdue ${oldest} ${oldest === 1 ? 'day' : 'days'}` : `en eski gecikme ${oldest} gün`)
        : (en ? 'no overdue invoices' : 'geciken fatura yok')
    },
    {
      key: 'limit', points: limitPoints, max: 20,
      basis: en ? `${Math.round(utilisation * 100)}% of limit in use` : `limitin %${Math.round(utilisation * 100)}'i kullanımda`
    }
  ]

  const score = Math.round(components.reduce((sum, item) => sum + item.points, 0))
  const band = score >= 60 ? 'high' : score >= 35 ? 'medium' : 'low'
  return { score, band, components, balance, utilisation, openDisputes: disputes.length, oldestOverdue: oldest }
}

/** Kullanılabilir limit; eksiye düşebilir (limit aşımı) */
export const creditAvailable = (state: VadeState, customer: Customer) =>
  customer.creditLimit - openBalance(state, customer.id)

/* ------------------------------------------------------ tahsilat önceliği */

/**
 * Tahsilat sırası. En büyük tutarı değil, "beklenen getirisi en yüksek"
 * alacağı öne alır: tutar × risk ağırlığı × yaş ağırlığı. İtirazlı faturalar
 * listeden çıkar — çözülmemiş itirazın üstüne tahsilat baskısı yapılmaz.
 */
export function collectionQueue(state: VadeState, today = todayISO()) {
  const disputed = new Set(state.disputes.filter(item => item.status === 'open').map(item => item.invoiceId))
  return state.invoices
    .filter(invoice => daysOverdue(invoice, today) > 0 && !disputed.has(invoice.id))
    .map(invoice => {
      const customer = state.customers.find(item => item.id === invoice.customerId)!
      const risk = riskScore(state, customer, today)
      const overdue = daysOverdue(invoice, today)
      const amount = openAmount(invoice)
      // Yaş ağırlığı 90 günde doyuma ulaşır: daha eskisi daha da acil sayılmaz,
      // çünkü o noktada sorun tahsilat değil, tahsil kabiliyetidir.
      const ageWeight = 1 + Math.min(overdue, 90) / 90
      const riskWeight = 1 + risk.score / 100
      const promise = state.promises.find(item => item.invoiceId === invoice.id && item.status === 'open')
      return { invoice, customer, risk, overdue, amount, promise, priority: amount * ageWeight * riskWeight }
    })
    .sort((a, b) => b.priority - a.priority)
}

/** Faturaya tahsilat baskısı yapılabilir mi? */
export function dunningBlock(state: VadeState, invoiceId: string): Dispute | null {
  return state.disputes.find(item => item.invoiceId === invoiceId && item.status === 'open') || null
}

/** Bu ay tahsil edilen tutar */
export function collectedThisMonth(state: VadeState, today = todayISO()) {
  const monthStart = today.slice(0, 7)
  return state.invoices
    .filter(invoice => invoice.settledAt?.startsWith(monthStart))
    .reduce((sum, invoice) => sum + invoice.paid, 0)
}

/** Açık taahhüt altındaki tutar */
export const promisedAmount = (state: VadeState) =>
  state.promises.filter(item => item.status === 'open').reduce((sum, item) => sum + item.amount, 0)

export const findCustomer = (state: VadeState, id: string) => state.customers.find(item => item.id === id)
export const findInvoice = (state: VadeState, id: string) => state.invoices.find(item => item.id === id)

export type PromiseWithContext = PaymentPromise & { customer?: Customer; invoice?: Invoice }
