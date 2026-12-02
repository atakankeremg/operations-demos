export type Locale = 'TR' | 'EN'

/** ABC sınıfı — değer ve hareket sıklığından türetilir, elle atanmaz */
export type AbcClass = 'A' | 'B' | 'C'

/** Farkın nedeni. "Düzelt" demek yetmez; nedeni kaydedilmeyen fark tekrar eder. */
export type VarianceCause =
  | 'recount'      // yeniden sayım gerekiyor, henüz sınıflandırılamaz
  | 'pending'      // bekleyen hareket açıklıyor (mal kabul / sevk işlenmemiş)
  | 'location'     // ürün başka lokasyonda bulundu
  | 'shrinkage'    // gerçek kayıp: hasar, fire, kayıp
  | 'systemError'  // kayıt hatası (yanlış birim, çift giriş)

export type VarianceStatus = 'open' | 'recounting' | 'resolved'

export interface Sku {
  id: string
  code: string
  name: string
  category: string
  unit: string
  /** Birim maliyet (TRY) */
  unitCost: number
  /** Son 12 ayda kaç hareket gördü — ABC'nin sıklık bacağı */
  movementsPerYear: number
  /** Sistemdeki kayıtlı miktar */
  onHand: number
  location: string
  /** Sayım periyodu bu sınıftan gelir; kayıtta tutulmaz */
}

export interface CountTask {
  id: string
  skuId: string
  location: string
  /** Planlanan sayım tarihi */
  dueAt: string
  /** Sayıldıysa */
  countedAt?: string
  countedBy?: string
  /** Sayılan miktar; sistemdekiyle farkı varyans üretir */
  countedQty?: number
  /** İkinci sayım (tolerans aşımında zorunlu) */
  recountQty?: number
  recountAt?: string
  recountBy?: string
}

export interface Variance {
  id: string
  taskId: string
  skuId: string
  /** Sistem miktarı − sayılan miktar */
  difference: number
  /** Farkın parasal değeri (mutlak) */
  value: number
  status: VarianceStatus
  cause?: VarianceCause
  note?: string
  openedAt: string
  resolvedAt?: string
  resolvedBy?: string
  /** Düzeltme stok kaydına işlendi mi? */
  adjusted?: boolean
}

/** İşlenmemiş hareket — farkı açıklayabilir, düzeltmeden önce kontrol edilir */
export interface PendingMovement {
  id: string
  skuId: string
  kind: 'receipt' | 'issue'
  quantity: number
  reference: string
  createdAt: string
  note: string
}

export interface LedgerEntry {
  id: string
  skuId: string
  type: 'count' | 'recount' | 'variance' | 'adjustment' | 'plan'
  title: string
  detail: string
  occurredAt: string
  actor: string
}

export interface RafState {
  skus: Sku[]
  tasks: CountTask[]
  variances: Variance[]
  pending: PendingMovement[]
  ledger: LedgerEntry[]
  /** Son 12 haftanın haftalık kayıp değeri (TRY) — en eski → en yeni */
  shrinkHistory: number[]
  lastUpdated: string
}
