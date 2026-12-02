/**
 * Kullanıcı tercihleri.
 *
 * Dil seçimi ve görünüm tercihleri (kanban/liste, dönem seçimi gibi) demo
 * kapatılıp açılınca sıfırlanıyordu. Kurumsal üründe beklenen, uygulamanın
 * kullanıcıyı hatırlamasıdır.
 *
 * Bilerek saklanmayanlar: arama kutusu ve filtre seçimleri. Demoya geri dönen
 * biri, neden filtrelenmiş olduğunu hatırlamadığı bir listeyle karşılaşmasın.
 */

import { useCallback, useEffect, useState } from 'react'

const PREFIX = 'ops-demo-pref:'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    // Gizli pencere veya depolama kapalı: tercih bu oturumda saklanmaz
    return fallback
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* yok say */
  }
}

/**
 * Dil tercihi hiç seçilmemişse demo, açıldığı sayfanın dilinde başlar:
 * İngilizce ana sayfada (/) EN, Türkçe sayfada (/tr/) TR.
 */
function pageDefault<T>(key: string, fallback: T): T {
  if (!key.endsWith('.locale') || fallback !== 'TR') return fallback
  return (document.documentElement.lang === 'en' ? 'EN' : 'TR') as T
}

/**
 * useState gibi çalışır, ama değer tarayıcıda saklanır.
 *
 *   const [locale, setLocale] = usePref<'TR' | 'EN'>('vade.locale', 'TR')
 */
export function usePref<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, pageDefault(key, fallback)))

  const update = useCallback((next: T | ((current: T) => T)) => {
    setValue(current => {
      const resolved = typeof next === 'function' ? (next as (c: T) => T)(current) : next
      write(key, resolved)
      return resolved
    })
  }, [key])

  // Aynı tercih başka bir sekmede değiştiyse burada da güncellenir
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== PREFIX + key || event.newValue === null) return
      try {
        setValue(JSON.parse(event.newValue) as T)
      } catch {
        /* bozuk değer: yok say */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  return [value, update] as const
}
