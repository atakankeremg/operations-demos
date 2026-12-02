import { useMemo } from 'react'
import { parse } from './metrics'
import type { Locale } from './types'

/**
 * Sayı ve saat biçimleri dile göre: TR 1.250,5 · %12,5 — EN 1,250.5 · 12.5%.
 * Bileşenler biçimi buradan alır; iki dilde de aynı yerde aynı kural geçer.
 */
export function useFormat(locale: Locale) {
  return useMemo(() => {
    const tag = locale === 'TR' ? 'tr-TR' : 'en-GB'
    const n = (value: number, digits = 1) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    const int = (value: number) => Math.round(value).toLocaleString(tag)
    const mw = (kw: number) => `${n(kw / 1000)} MW`
    const mwh = (kwh: number) => `${n(kwh / 1000)} MWh`
    const kwh = (value: number) => `${int(value)} kWh`
    const pct = (value: number, digits = 1) => (locale === 'TR' ? `%${n(value, digits)}` : `${n(value, digits)}%`)
    // Yalnız tarih yazılmışsa yerel gece yarısı sayılır; UTC kayması güne yansımasın
    const toDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00` : iso)
    const clock = (iso: string) => new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(toDate(iso))
    const day = (iso: string) => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }).format(toDate(iso))
    const dayLong = (iso: string) => new Intl.DateTimeFormat(tag, { weekday: 'short', day: 'numeric', month: 'short' }).format(toDate(iso))
    /** Bugünse yalnız saat, değilse gün + saat */
    const when = (iso: string) => {
      const today = new Date().toDateString() === toDate(iso).toDateString()
      return today ? clock(iso) : `${day(iso)} ${clock(iso)}`
    }
    const hours = (value: number) => {
      if (value < 1) return `${Math.round(value * 60)} ${locale === 'TR' ? 'dk' : 'min'}`
      return `${n(value, value >= 10 ? 0 : 1)} ${locale === 'TR' ? 'sa' : 'h'}`
    }
    const relative = (iso: string, now = Date.now()) => {
      const diff = parse(iso) - now
      const abs = Math.abs(diff)
      const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' })
      if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), 'minute')
      if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), 'hour')
      return rtf.format(Math.round(diff / 86_400_000), 'day')
    }
    return { tag, n, int, mw, mwh, kwh, pct, clock, day, dayLong, when, hours, relative }
  }, [locale])
}

export type Format = ReturnType<typeof useFormat>
