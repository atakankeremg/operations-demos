/**
 * Demo saati.
 *
 * Tohum veriler sabit bir tarihe (senaryo tarihine) göre yazıldı. Sabit
 * bırakılırsa demo zamanla eskiyor: eylülde açan biri ağustos tarihlerini
 * "bugün" diye görüyor, gecikmiş kalibrasyon sayısı yanlış çıkıyor.
 *
 * Burada tohumdaki tüm tarihler, senaryo tarihi bugüne denk gelecek şekilde
 * topluca kaydırılır. Kayıtlar arasındaki mesafe korunur — yani "3 gün sonra
 * termin" her zaman 3 gün sonradır — ama demo her açılışta güncel olur.
 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
/* Saatli damgalar da kaydırılmalı: iş emri alınma ve termin saatleri bu
   biçimde yazılıyor, yalnız tarihleri kaydırmak kuyruğu geçmişte bırakıp
   "termin bugün" etiketini aylar öncesine denk getiriyordu. */
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([\d:.]+)$/
const DAY = 86_400_000

/** Gün başlangıcına yuvarlar; saat farkı kaymaya yol açmasın */
const startOfDay = (value: number) => new Date(value).setHours(0, 0, 0, 0)

const pad = (value: number) => String(value).padStart(2, '0')
const toISODate = (time: number) => {
  const date = new Date(time)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Senaryo tarihi ile bugün arasındaki gün farkı */
export function shiftDays(anchorISO: string, today = Date.now()) {
  return Math.round((startOfDay(today) - startOfDay(new Date(anchorISO).getTime())) / DAY)
}

/** 'YYYY-MM-DD' değerini gün sayısı kadar ileri alır */
export function shiftDate(value: string, days: number) {
  return toISODate(new Date(value).getTime() + days * DAY)
}

/**
 * Nesnedeki tüm 'YYYY-MM-DD' dizelerini kaydırır.
 * Diğer alanlara dokunmaz; kopya döner, tohum bozulmaz.
 */
export function shiftSeedDates<T>(seed: T, days: number): T {
  if (days === 0) return seed
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') {
      if (DATE_ONLY.test(value)) return shiftDate(value, days)
      const withTime = DATE_TIME.exec(value)
      // Günü kaydır, saati olduğu gibi bırak: senaryodaki saat anlamlı
      return withTime ? `${shiftDate(withTime[1], days)}T${withTime[2]}` : value
    }
    if (Array.isArray(value)) return value.map(walk)
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {}
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) out[key] = walk(item)
      return out
    }
    return value
  }
  return walk(seed) as T
}

/** Demonun "bugün"ü — her yerde bunun kullanılması gerekir */
export const demoToday = () => toISODate(Date.now())
