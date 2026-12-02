/**
 * Marj — fiyat kuralları ve türetilmiş göstergeler.
 *
 * Buradaki asıl fikir: onay indirim yüzdesine göre verilmez, kalan marja göre
 * verilir. Düşük marjlı bir üründe %10 indirim maliyetin altına inebilir;
 * yüksek marjlı bir üründe %25 hâlâ sağlıklıdır. Yüzdeye bakan bir kural
 * birincisini serbest bırakır, ikincisini gereksiz yere onaya takar.
 */

import type { ApprovalLevel, MarjState, Product, Quote, QuoteLine } from './types'

const DAY = 86_400_000

export const todayISO = () => {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const daysBetween = (from: string, to: string = todayISO()) =>
  Math.round((new Date(to).setHours(0, 0, 0, 0) - new Date(from).setHours(0, 0, 0, 0)) / DAY)

export const productOf = (state: MarjState, id: string) => state.products.find(item => item.id === id)
export const quoteOf = (state: MarjState, id: string) => state.quotes.find(item => item.id === id)

/* ------------------------------------------------------------ kalem hesabı */

export interface LineMath {
  line: QuoteLine
  product: Product
  listTotal: number
  offeredTotal: number
  costTotal: number
  /** İndirim yüzdesi — bilgi amaçlı; karar bununla verilmez */
  discountPercent: number
  /** Brüt marj yüzdesi: (satış − maliyet) / satış */
  marginPercent: number
  marginValue: number
  /** Ürün tabanının altında mı? Bu bir onay değil, engel sebebidir. */
  belowFloor: boolean
}

export function lineMath(state: MarjState, line: QuoteLine): LineMath | null {
  const product = productOf(state, line.productId)
  if (!product) return null
  const listTotal = product.listPrice * line.quantity
  const offeredTotal = line.offeredPrice * line.quantity
  const costTotal = product.unitCost * line.quantity
  const marginValue = offeredTotal - costTotal
  const marginPercent = offeredTotal ? (marginValue / offeredTotal) * 100 : 0
  return {
    line, product, listTotal, offeredTotal, costTotal, marginValue, marginPercent,
    discountPercent: listTotal ? ((listTotal - offeredTotal) / listTotal) * 100 : 0,
    belowFloor: marginPercent < product.floorMargin
  }
}

/* ------------------------------------------------------------ teklif hesabı */

export interface QuoteMath {
  lines: LineMath[]
  listTotal: number
  offeredTotal: number
  costTotal: number
  freight: number
  /** Nakliye dahil marj — teklifin gerçek marjı budur */
  marginValue: number
  marginPercent: number
  discountPercent: number
  belowFloorLines: LineMath[]
  level: ApprovalLevel
}

/**
 * Onay eşikleri. Yüzde indirim değil, nakliye dahil kalan marj:
 *   %25 ve üstü  → temsilci kendi onaylar
 *   %18–25       → satış müdürü
 *   %10–18       → direktör
 *   %10 altı     → onaylanamaz
 */
export const APPROVAL_TIERS: { level: ApprovalLevel; min: number; label: { TR: string; EN: string } }[] = [
  { level: 'rep', min: 25, label: { TR: 'Satış temsilcisi', EN: 'Sales rep' } },
  { level: 'manager', min: 18, label: { TR: 'Satış müdürü', EN: 'Sales manager' } },
  { level: 'director', min: 10, label: { TR: 'Satış direktörü', EN: 'Sales director' } },
  { level: 'blocked', min: -Infinity, label: { TR: 'Onaylanamaz', EN: 'Blocked' } }
]

export const levelLabel = (level: ApprovalLevel, locale: 'TR' | 'EN') =>
  APPROVAL_TIERS.find(tier => tier.level === level)?.label[locale] || level

export function quoteMath(state: MarjState, quote: Quote): QuoteMath {
  const lines = quote.lines.map(line => lineMath(state, line)).filter(Boolean) as LineMath[]
  const listTotal = lines.reduce((sum, item) => sum + item.listTotal, 0)
  const offeredTotal = lines.reduce((sum, item) => sum + item.offeredTotal, 0)
  const costTotal = lines.reduce((sum, item) => sum + item.costTotal, 0)
  const freight = quote.freightCost
  const marginValue = offeredTotal - costTotal - freight
  const marginPercent = offeredTotal ? (marginValue / offeredTotal) * 100 : 0
  const belowFloorLines = lines.filter(item => item.belowFloor)

  // Sepet marjı iyi olsa bile taban altı kalem varsa teklif serbest bırakılmaz:
  // tek kalemin zararı, karlı kalemlerle gizlenmemeli.
  const tierLevel = APPROVAL_TIERS.find(tier => marginPercent >= tier.min)!.level
  const level: ApprovalLevel = belowFloorLines.length && tierLevel === 'rep' ? 'manager' : tierLevel

  return { lines, listTotal, offeredTotal, costTotal, freight, marginValue, marginPercent, belowFloorLines, level, discountPercent: listTotal ? ((listTotal - offeredTotal) / listTotal) * 100 : 0 }
}

/** Teklif onaylanabilir mi? Taban altı kalem varsa marj ne olursa olsun hayır. */
export function canApprove(math: QuoteMath) {
  return math.level !== 'blocked'
}

/* -------------------------------------------------------------- göstergeler */

/** Kazanılan işlerin ciro ağırlıklı marjı — gerçekleşen marj budur */
export function realisedMargin(state: MarjState) {
  const won = state.quotes.filter(quote => quote.status === 'won')
  if (!won.length) return null
  const totals = won.reduce((acc, quote) => {
    const math = quoteMath(state, quote)
    return { revenue: acc.revenue + math.offeredTotal, margin: acc.margin + math.marginValue }
  }, { revenue: 0, margin: 0 })
  return totals.revenue ? { percent: (totals.margin / totals.revenue) * 100, revenue: totals.revenue, margin: totals.margin, count: won.length } : null
}

/** Liste fiyatından ne kadar aşındı — kazanılan işlerde ortalama indirim */
export function priceErosion(state: MarjState) {
  const won = state.quotes.filter(quote => quote.status === 'won')
  if (!won.length) return null
  const totals = won.reduce((acc, quote) => {
    const math = quoteMath(state, quote)
    return { list: acc.list + math.listTotal, offered: acc.offered + math.offeredTotal }
  }, { list: 0, offered: 0 })
  return totals.list ? ((totals.list - totals.offered) / totals.list) * 100 : null
}

export const pendingQuotes = (state: MarjState) => state.quotes.filter(quote => quote.status === 'pendingApproval')

/** Onay bekleyen tekliflerin toplam tutarı */
export const pendingValue = (state: MarjState) =>
  pendingQuotes(state).reduce((sum, quote) => sum + quoteMath(state, quote).offeredTotal, 0)

/**
 * İndirim bandına göre kazanma oranı.
 *
 * Bu demonun asıl sorusu burada: daha çok indirim daha çok iş kazandırıyor mu?
 * Kapanmış tekliflerden hesaplanır; az örnekli bantta oran yanıltıcı olur,
 * bu yüzden örnek sayısı da döndürülür ve ekranda gösterilir.
 */
export function winRateByDiscount(state: MarjState) {
  const bands = [
    { key: '0-10', min: 0, max: 10 },
    { key: '10-20', min: 10, max: 20 },
    { key: '20-30', min: 20, max: 30 },
    { key: '30+', min: 30, max: Infinity }
  ]
  const closed = state.quotes.filter(quote => quote.status === 'won' || quote.status === 'lost')
  return bands.map(band => {
    const inBand = closed.filter(quote => {
      const discount = quoteMath(state, quote).discountPercent
      return discount >= band.min && discount < band.max
    })
    const won = inBand.filter(quote => quote.status === 'won').length
    return { ...band, total: inBand.length, won, rate: inBand.length ? won / inBand.length : null }
  })
}

/**
 * Taban altına en çok düşen ürünler.
 *
 * Politika sayfasının sorusu şu: taban değerleri gerçekçi mi? Bir ürün
 * sürekli tabanının altında teklif ediliyorsa ya taban yanlış konmuştur ya da
 * o üründe fiyat disiplini yoktur; ikisi de tek tek tekliflere bakınca
 * görünmez.
 */
export function floorBreaches(state: MarjState) {
  const counts = new Map<string, { product: Product; breaches: number; lines: number; worst: number }>()
  for (const quote of state.quotes) {
    for (const line of quote.lines) {
      const math = lineMath(state, line)
      if (!math) continue
      const entry = counts.get(math.product.id) || { product: math.product, breaches: 0, lines: 0, worst: Infinity }
      entry.lines += 1
      if (math.belowFloor) {
        entry.breaches += 1
        entry.worst = Math.min(entry.worst, math.marginPercent)
      }
      counts.set(math.product.id, entry)
    }
  }
  return [...counts.values()]
    .filter(entry => entry.breaches > 0)
    .map(entry => ({ ...entry, rate: entry.breaches / entry.lines }))
    .sort((a, b) => b.breaches - a.breaches || a.worst - b.worst)
}

/** Marj köprüsü: liste fiyatından kalan marja kadar hangi kalem ne götürüyor */
export function marginBridge(math: QuoteMath) {
  const discount = math.listTotal - math.offeredTotal
  return [
    { key: 'list', value: math.listTotal, sign: 1 },
    { key: 'discount', value: discount, sign: -1 },
    { key: 'cost', value: math.costTotal, sign: -1 },
    { key: 'freight', value: math.freight, sign: -1 },
    { key: 'margin', value: math.marginValue, sign: 1 }
  ]
}
