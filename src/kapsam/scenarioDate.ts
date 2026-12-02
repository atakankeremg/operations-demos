/**
 * Kapsam senaryo takvimi.
 *
 * Veri 12.08.2026 gününe kurgulanmıştı: keşifler, talepler ve saha kayıtları
 * o günün çevresine yerleşir. Sabit bırakılırsa demo zamanla eskiyor.
 *
 * Gün farkını paylaşılan demo saati hesaplar (demo-kit/clock); burada yalnız
 * kapsam'ın kullandığı biçimler var. Kapsam kendi tohumunu dört ayrı
 * localStorage anahtarıyla saklıyor, yani clock'un `shiftSeedDates` toplu
 * kaydırmasına tek noktadan giremiyor; tarihler kaynağında sarılıyor.
 */

import { shiftDate, shiftDays } from '../demo-kit/clock'

const ANCHOR = '2026-08-12'
const SHIFT_DAYS = shiftDays(ANCHOR)

const pad = (value: number) => String(value).padStart(2, '0')

/** '2026-08-12' veya '2026-08-12T09:00:00' → bugüne kaydırılmış hâli */
export const at = (value: string) => {
  const [datePart, timePart] = value.split('T')
  const shifted = shiftDate(datePart, SHIFT_DAYS)
  return timePart ? `${shifted}T${timePart}` : shifted
}

/** Ekrana hazır gg.aa.yyyy damgaları için aynı kaydırma. */
export const atDisplay = (value: string) => {
  const [day, month, year] = value.split('.')
  const [shiftedYear, shiftedMonth, shiftedDay] = shiftDate(`${year}-${month}-${day}`, SHIFT_DAYS).split('-')
  return `${shiftedDay}.${shiftedMonth}.${shiftedYear}`
}

/**
 * Aylık seriler ay bazında kaydırılır. Gün farkıyla kaydırmak ayın ortasına
 * düşürür ve grafik ekseni "Mar, Nis…" yerine kırık tarihler gösterirdi.
 */
const anchorDate = new Date(`${ANCHOR}T00:00:00`)
const rightNow = new Date()
const SHIFT_MONTHS =
  (rightNow.getFullYear() - anchorDate.getFullYear()) * 12 + (rightNow.getMonth() - anchorDate.getMonth())

export const atMonth = (value: string) => {
  const [year, month] = value.split('-').map(Number)
  const total = year * 12 + (month - 1) + SHIFT_MONTHS
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`
}

/** Senaryo gününden sapma: 0 bugün, -1 dün. Ekranda gösterilen başlıklar için. */
export const scenarioDay = (offset = 0) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}
