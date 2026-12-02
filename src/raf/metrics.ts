/**
 * Raf — türetilmiş göstergeler ve sayım kuralları.
 *
 * Buradaki asıl fikir şu: bir fark otomatik olarak hata değildir. Sayım yanlış
 * olabilir, işlenmemiş bir hareket olabilir, ürün başka rafta olabilir ya da
 * gerçekten kaybolmuş olabilir. Dördü farklı işlem gerektirir; hepsini "stoğu
 * düzelt" diye kapatmak farkın nedenini gizler ve aynı fark tekrar eder.
 */

import type { AbcClass, CountTask, RafState, Sku, Variance, VarianceCause } from './types'

const DAY = 86_400_000

export const todayISO = () => {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const startOfDay = (value: string) => new Date(value).setHours(0, 0, 0, 0)
export const daysBetween = (from: string, to: string = todayISO()) =>
  Math.round((startOfDay(to) - startOfDay(from)) / DAY)

/* ------------------------------------------------------- ABC sınıflandırma */

/** Yıllık kullanım değeri: birim maliyet × yıllık hareket */
export const annualValue = (sku: Sku) => sku.unitCost * sku.movementsPerYear

/**
 * ABC sınıfı, elle atanmaz: ürünler yıllık kullanım değerine göre sıralanır,
 * kümülatif değerin ilk %70'i A, sonraki %20'si B, kalanı C olur (Pareto).
 * Bu yüzden bir ürünün sınıfı, portföydeki diğer ürünlere göre değişir.
 */
export function abcMap(state: RafState): Map<string, AbcClass> {
  const ranked = [...state.skus].sort((a, b) => annualValue(b) - annualValue(a))
  const total = ranked.reduce((sum, sku) => sum + annualValue(sku), 0)
  const map = new Map<string, AbcClass>()
  let cumulative = 0
  for (const sku of ranked) {
    cumulative += annualValue(sku)
    const share = total ? cumulative / total : 0
    map.set(sku.id, share <= 0.7 ? 'A' : share <= 0.9 ? 'B' : 'C')
  }
  return map
}

/** Sayım periyodu sınıftan gelir: A ayda bir, B üç ayda bir, C yılda bir */
export const countIntervalDays: Record<AbcClass, number> = { A: 30, B: 90, C: 365 }

/**
 * Tolerans: A sınıfında dar, C sınıfında geniş. Değeri yüksek ürünün küçük
 * farkı da önemlidir; ucuz sarf malzemesinde birkaç adet fark normaldir.
 */
export const tolerancePercent: Record<AbcClass, number> = { A: 1, B: 2, C: 5 }

/** Tolerans, yüzde ile birlikte en az 1 adetlik pay bırakır (yuvarlama payı) */
export function toleranceQty(sku: Sku, abc: AbcClass) {
  return Math.max(1, (sku.onHand * tolerancePercent[abc]) / 100)
}

/* ------------------------------------------------------------- sayım akışı */

export const skuOf = (state: RafState, id: string) => state.skus.find(sku => sku.id === id)
export const taskOf = (state: RafState, id: string) => state.tasks.find(task => task.id === id)

/** Sayılmış mı? */
export const isCounted = (task: CountTask) => task.countedQty !== undefined

/** Sistem miktarı ile sayılan arasındaki fark (pozitif = sistemde fazla görünüyor) */
export function differenceOf(state: RafState, task: CountTask) {
  const sku = skuOf(state, task.skuId)
  if (!sku || task.countedQty === undefined) return 0
  const counted = task.recountQty ?? task.countedQty
  return sku.onHand - counted
}

/**
 * Yeniden sayım zorunlu mu?
 * Tolerans dışı ilk sayım tek başına düzeltme gerekçesi olamaz — önce
 * sayımın kendisi doğrulanır. İkinci sayım yapılmışsa kural düşer.
 */
export function needsRecount(state: RafState, task: CountTask, abc: AbcClass) {
  const sku = skuOf(state, task.skuId)
  if (!sku || task.countedQty === undefined || task.recountQty !== undefined) return false
  return Math.abs(sku.onHand - task.countedQty) > toleranceQty(sku, abc)
}

/** Bu ürünü açıklayabilecek işlenmemiş hareketler */
export const pendingFor = (state: RafState, skuId: string) =>
  state.pending.filter(movement => movement.skuId === skuId)

/**
 * İşlenmemiş hareket farkı açıklıyor mu?
 * Mal kabul işlenmemişse sayım sistemden fazla çıkar; sevk işlenmemişse eksik.
 */
export function pendingExplains(state: RafState, skuId: string, difference: number) {
  const net = pendingFor(state, skuId).reduce(
    (sum, movement) => sum + (movement.kind === 'receipt' ? -movement.quantity : movement.quantity),
    0
  )
  return net !== 0 && Math.sign(net) === Math.sign(difference) && Math.abs(net) >= Math.abs(difference)
}

/* ---------------------------------------------------------- göstergeler */

/**
 * Sayım doğruluğu: tolerans içinde kalan sayımların oranı.
 * Sayılmamış görevler paydaya girmez — yapılmamış işin doğruluğu ölçülmez.
 */
export function countAccuracy(state: RafState) {
  const abc = abcMap(state)
  const counted = state.tasks.filter(isCounted)
  if (!counted.length) return null
  const within = counted.filter(task => {
    const sku = skuOf(state, task.skuId)
    if (!sku) return false
    return Math.abs(differenceOf(state, task)) <= toleranceQty(sku, abc.get(task.skuId) || 'C')
  })
  return { ratio: within.length / counted.length, counted: counted.length, within: within.length }
}

/** Plan uyumu: vadesi gelmiş görevlerin kaçı sayılmış */
export function planCompliance(state: RafState, today = todayISO()) {
  const due = state.tasks.filter(task => daysBetween(task.dueAt, today) >= 0)
  if (!due.length) return null
  const done = due.filter(isCounted)
  return { ratio: done.length / due.length, due: due.length, done: done.length }
}

/** Gecikmiş sayımlar */
export const overdueTasks = (state: RafState, today = todayISO()) =>
  state.tasks.filter(task => !isCounted(task) && daysBetween(task.dueAt, today) > 0)

/** Açık farkların toplam değeri */
export const openVarianceValue = (state: RafState) =>
  state.variances.filter(variance => variance.status !== 'resolved').reduce((sum, variance) => sum + variance.value, 0)

/** Kayıp olarak kapatılmış farkların değeri — gerçek stok kaybı budur */
export const shrinkageValue = (state: RafState) =>
  state.variances
    .filter(variance => variance.status === 'resolved' && variance.cause === 'shrinkage')
    .reduce((sum, variance) => sum + variance.value, 0)

/** Kayıp eğilimi: geçmiş haftalar tohumdan, bu hafta canlı hesaptan */
export function shrinkSeries(state: RafState, weeks: number) {
  const history = state.shrinkHistory.slice(-Math.max(0, weeks - 1))
  return [...history, Math.round(shrinkageValue(state))]
}

/** Farkların nedene göre dağılımı — hangi sorun tekrar ediyor? */
export function causeBreakdown(state: RafState) {
  const causes: VarianceCause[] = ['pending', 'location', 'shrinkage', 'systemError']
  const resolved = state.variances.filter(variance => variance.status === 'resolved' && variance.cause)
  return causes.map(cause => ({
    cause,
    count: resolved.filter(variance => variance.cause === cause).length,
    value: resolved.filter(variance => variance.cause === cause).reduce((sum, variance) => sum + variance.value, 0)
  }))
}

/**
 * Fark kuyruğu: değeri yüksek ve eski olan önce. Yeniden sayım bekleyenler
 * ayrı işaretlenir, çünkü onlar için henüz karar verilemez.
 */
export function varianceQueue(state: RafState, today = todayISO()) {
  const abc = abcMap(state)
  return state.variances
    .filter(variance => variance.status !== 'resolved')
    .map(variance => {
      const sku = skuOf(state, variance.skuId)!
      const task = taskOf(state, variance.taskId)!
      const cls = abc.get(variance.skuId) || 'C'
      const age = daysBetween(variance.openedAt, today)
      return {
        variance, sku, task, abc: cls, age,
        recountRequired: needsRecount(state, task, cls),
        explained: pendingExplains(state, variance.skuId, variance.difference),
        priority: variance.value * (1 + Math.min(age, 30) / 30)
      }
    })
    .sort((a, b) => b.priority - a.priority)
}

export const causeLabels: Record<VarianceCause, { TR: string; EN: string }> = {
  recount: { TR: 'Yeniden sayım', EN: 'Recount' },
  pending: { TR: 'Bekleyen hareket', EN: 'Pending movement' },
  location: { TR: 'Yanlış lokasyon', EN: 'Wrong location' },
  shrinkage: { TR: 'Gerçek kayıp', EN: 'Shrinkage' },
  systemError: { TR: 'Kayıt hatası', EN: 'System error' }
}
