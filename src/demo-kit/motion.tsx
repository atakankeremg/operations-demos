/**
 * Demo hareket yardımcıları — motion.css ile birlikte çalışır.
 * Dört demo da aynı hareket dilini buradan alır.
 */

import React, { useEffect, useRef, useState } from 'react'

/** Kullanıcı hareketi azaltmayı seçmiş mi? */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const listener = () => setReduced(query.matches)
    query.addEventListener('change', listener)
    return () => query.removeEventListener('change', listener)
  }, [])
  return reduced
}

/**
 * Sayıyı hedefe doğru sayar. Hareket azaltmada ve ilk değerde anında yazar;
 * canlı sayaçlar (saniyede bir güncellenen kesinti maliyeti gibi) için
 * `live` verilir, o zaman animasyon yapılmaz, yalnızca değer basılır.
 */
export function useCountUp(value: number, { duration = 700, live = false } = {}) {
  const reduced = usePrefersReducedMotion()
  const [shown, setShown] = useState(value)
  const fromRef = useRef(value)
  const frameRef = useRef(0)
  const firstRef = useRef(true)

  useEffect(() => {
    if (reduced || live || firstRef.current) {
      firstRef.current = false
      fromRef.current = value
      setShown(value)
      return
    }
    const from = fromRef.current
    const delta = value - from
    if (!delta) return
    const start = performance.now()
    const step = (nowTs: number) => {
      const progress = Math.min(1, (nowTs - start) / duration)
      // easeOutCubic: hızlı başlar, hedefte yumuşak durur
      const eased = 1 - Math.pow(1 - progress, 3)
      setShown(from + delta * eased)
      if (progress < 1) frameRef.current = requestAnimationFrame(step)
      else fromRef.current = value
    }
    frameRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameRef.current)
  }, [value, duration, reduced, live])

  return shown
}

/**
 * Değer her değiştiğinde kısa bir vurgu sınıfı döndürür.
 * Sayının değiştiğini gözden kaçırmamak için.
 */
export function useTick(value: unknown, ms = 260) {
  const [ticking, setTicking] = useState(false)
  const firstRef = useRef(true)
  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false
      return
    }
    setTicking(true)
    const timer = window.setTimeout(() => setTicking(false), ms)
    return () => window.clearTimeout(timer)
  }, [value, ms])
  return ticking ? ' dk-tick' : ''
}

/** Sıralı giriş için stil nesnesi: <div className="dk-rise" style={stagger(i)}> */
export const stagger = (index: number, step?: number): React.CSSProperties =>
  ({ ['--dk-i' as string]: index, ...(step ? { ['--dk-step' as string]: `${step}ms` } : {}) })

/**
 * Rota veya sekme değişince içeriği yerinde tazeler.
 * key değiştiği için React alt ağacı yeniden kurar, animasyon baştan oynar.
 */
export function Swap({ token, className = '', children }: { token: string; className?: string; children: React.ReactNode }) {
  return (
    <div key={token} className={`dk-swap ${className}`.trim()}>
      {children}
    </div>
  )
}
