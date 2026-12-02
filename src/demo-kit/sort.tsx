/**
 * Tablo sıralaması.
 *
 * Kurumsal bir listede sütun başlığına tıklayıp sıralayabilmek beklenir;
 * bu olmadığında tablo "okunacak bir çıktı" gibi durur, "çalışılan bir ekran"
 * gibi değil.
 *
 * Erişilebilirlik: başlık gerçek bir düğmedir (klavyeyle çalışır) ve th
 * üzerindeki aria-sort ile durum ekran okuyucuya bildirilir.
 */

import React, { useCallback, useMemo, useState } from 'react'

export type SortDirection = 'asc' | 'desc'
export interface SortState<K extends string> { key: K; direction: SortDirection }

type Accessors<T> = Record<string, (row: T) => string | number | null | undefined>

/**
 * @param accessors her sütun için karşılaştırılacak değeri veren fonksiyon
 * @param initial   açılışta hangi sütun, hangi yön
 *
 * Sütun anahtarı accessors'tan çıkarılır; initial'dan çıkarılsaydı tek bir
 * anahtara daralır ve diğer sütunlar tür hatası verirdi.
 */
export function useSort<T, A extends Accessors<T>>(
  rows: T[],
  accessors: A,
  initial: { key: Extract<keyof A, string>; direction: SortDirection }
) {
  type K = Extract<keyof A, string>
  const [sort, setSort] = useState<SortState<K>>(initial)

  const toggle = useCallback((key: K) => {
    setSort(current =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        // Yeni sütuna geçerken yön, o sütun için anlamlı olan yönden başlar:
        // metinler artan, sayılar azalan (büyük olan önce görülmek istenir).
        : { key, direction: typeof accessors[key](rows[0]) === 'number' ? 'desc' : 'asc' }
    )
  }, [accessors, rows])

  const sorted = useMemo(() => {
    const read = accessors[sort.key]
    if (!read) return rows
    const factor = sort.direction === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const left = read(a)
      const right = read(b)
      // Boş değerler yönden bağımsız olarak sona gider: "veri yok" en altta kalsın
      if (left == null && right == null) return 0
      if (left == null) return 1
      if (right == null) return -1
      if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor
      return String(left).localeCompare(String(right), 'tr-TR', { numeric: true }) * factor
    })
  }, [rows, accessors, sort])

  return { sorted, sort, toggle }
}

interface SortHeaderProps<K extends string> {
  sortKey: K
  sort: SortState<K>
  onToggle: (key: K) => void
  children: React.ReactNode
  align?: 'left' | 'right'
  /** Sütun genişliği gibi ek özellikler için */
  className?: string
}

/** Sıralanabilir sütun başlığı — <th> olarak render edilir */
export function SortHeader<K extends string>({ sortKey, sort, onToggle, children, align = 'left', className = '' }: SortHeaderProps<K>) {
  const active = sort.key === sortKey
  return (
    <th
      className={`dk-th ${align === 'right' ? 'is-right' : ''} ${className}`.trim()}
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button type="button" className={`dk-sort${active ? ' is-active' : ''}`} onClick={() => onToggle(sortKey)}>
        <span>{children}</span>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {active
            ? (sort.direction === 'asc' ? <path d="M12 19V6M6 11l6-6 6 6" /> : <path d="M12 5v13M6 13l6 6 6-6" />)
            : <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />}
        </svg>
      </button>
    </th>
  )
}
