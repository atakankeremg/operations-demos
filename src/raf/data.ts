/**
 * Raf — sentetik tohum veri.
 *
 * Tarihler senaryo gününe göre yazıldı; store açılışta bugüne kaydırır.
 * Ürün ve firma adları uydurmadır.
 */

import type { RafState } from './types'

export const SCENARIO_DATE = '2026-09-27'

const day = (offset: number) => {
  const date = new Date(SCENARIO_DATE)
  date.setDate(date.getDate() + offset)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const createRafSeed = (): RafState => ({
  // Haftalık kayıp değeri: sabit tohumla üretilir, her açılışta aynı seri
  shrinkHistory: Array.from({ length: 11 }, (_, index) => {
    const wave = Math.sin(index / 3.1) * 0.3 + Math.sin(index / 1.7) * 0.12
    return Math.round(18_500 * (1 + wave - index / 90))
  }),

  skus: [
    { id: 'sku-01', code: 'HM-4021', name: 'Paslanmaz çelik rulman yatağı', category: 'Mekanik', unit: 'adet', unitCost: 1_840, movementsPerYear: 312, onHand: 148, location: 'A-02-04' },
    { id: 'sku-02', code: 'HM-4088', name: 'Hidrolik hortum 3/4"', category: 'Mekanik', unit: 'metre', unitCost: 410, movementsPerYear: 284, onHand: 620, location: 'A-03-11' },
    { id: 'sku-03', code: 'EL-2210', name: 'Servo motor sürücü kartı', category: 'Elektrik', unit: 'adet', unitCost: 14_600, movementsPerYear: 96, onHand: 22, location: 'B-01-02' },
    { id: 'sku-04', code: 'EL-2264', name: 'Kontaktör 40A', category: 'Elektrik', unit: 'adet', unitCost: 2_150, movementsPerYear: 168, onHand: 74, location: 'B-01-08' },
    { id: 'sku-05', code: 'SR-7710', name: 'Endüstriyel yağ EP2 18 kg', category: 'Sarf', unit: 'kova', unitCost: 3_280, movementsPerYear: 240, onHand: 36, location: 'C-04-01' },
    { id: 'sku-06', code: 'SR-7745', name: 'Filtre kartuşu 10 mikron', category: 'Sarf', unit: 'adet', unitCost: 690, movementsPerYear: 420, onHand: 210, location: 'C-04-06' },
    { id: 'sku-07', code: 'AM-9102', name: 'Oluklu mukavva koli 60×40', category: 'Ambalaj', unit: 'adet', unitCost: 42, movementsPerYear: 1_140, onHand: 4_800, location: 'D-01-01' },
    { id: 'sku-08', code: 'AM-9150', name: 'Streç film 500 mm', category: 'Ambalaj', unit: 'rulo', unitCost: 310, movementsPerYear: 560, onHand: 184, location: 'D-01-05' },
    { id: 'sku-09', code: 'MK-3301', name: 'Alüminyum profil 40×40', category: 'Mekanik', unit: 'metre', unitCost: 520, movementsPerYear: 78, onHand: 340, location: 'A-05-02' },
    { id: 'sku-10', code: 'EL-2318', name: 'Enkoder kablosu 5 m', category: 'Elektrik', unit: 'adet', unitCost: 1_260, movementsPerYear: 54, onHand: 48, location: 'B-02-07' },
    { id: 'sku-11', code: 'SR-7802', name: 'Eldiven nitril (100 lü)', category: 'Sarf', unit: 'kutu', unitCost: 480, movementsPerYear: 680, onHand: 96, location: 'C-01-03' },
    { id: 'sku-12', code: 'MK-3390', name: 'Zincir dişli Z25', category: 'Mekanik', unit: 'adet', unitCost: 2_940, movementsPerYear: 42, onHand: 31, location: 'A-06-09' }
  ],

  tasks: [
    // Sayılmış, farkı olanlar
    { id: 'tsk-01', skuId: 'sku-03', location: 'B-01-02', dueAt: day(-2), countedAt: day(-1), countedBy: 'Demo Kullanıcı 2', countedQty: 19 },
    { id: 'tsk-02', skuId: 'sku-07', location: 'D-01-01', dueAt: day(-3), countedAt: day(-2), countedBy: 'Demo Kullanıcı 5', countedQty: 4_742 },
    { id: 'tsk-03', skuId: 'sku-05', location: 'C-04-01', dueAt: day(-2), countedAt: day(-1), countedBy: 'Demo Kullanıcı 2', countedQty: 33 },
    { id: 'tsk-04', skuId: 'sku-01', location: 'A-02-04', dueAt: day(-4), countedAt: day(-3), countedBy: 'Demo Kullanıcı 1', countedQty: 146, recountQty: 146, recountAt: day(-2), recountBy: 'Demo Kullanıcı 5' },
    // Sayılmış, farkı olmayanlar
    { id: 'tsk-05', skuId: 'sku-06', location: 'C-04-06', dueAt: day(-5), countedAt: day(-4), countedBy: 'Demo Kullanıcı 5', countedQty: 210 },
    { id: 'tsk-06', skuId: 'sku-11', location: 'C-01-03', dueAt: day(-6), countedAt: day(-5), countedBy: 'Demo Kullanıcı 1', countedQty: 96 },
    // Sırada bekleyenler
    { id: 'tsk-07', skuId: 'sku-04', location: 'B-01-08', dueAt: day(0) },
    { id: 'tsk-08', skuId: 'sku-02', location: 'A-03-11', dueAt: day(1) },
    { id: 'tsk-09', skuId: 'sku-08', location: 'D-01-05', dueAt: day(2) },
    { id: 'tsk-10', skuId: 'sku-10', location: 'B-02-07', dueAt: day(-1) },
    { id: 'tsk-11', skuId: 'sku-09', location: 'A-05-02', dueAt: day(5) },
    { id: 'tsk-12', skuId: 'sku-12', location: 'A-06-09', dueAt: day(9) }
  ],

  variances: [
    { id: 'var-01', taskId: 'tsk-01', skuId: 'sku-03', difference: 3, value: 43_800, status: 'open', openedAt: day(-1) },
    { id: 'var-02', taskId: 'tsk-02', skuId: 'sku-07', difference: 58, value: 2_436, status: 'open', openedAt: day(-2) },
    { id: 'var-03', taskId: 'tsk-03', skuId: 'sku-05', difference: 3, value: 9_840, status: 'open', openedAt: day(-1) },
    { id: 'var-04', taskId: 'tsk-04', skuId: 'sku-01', difference: 2, value: 3_680, status: 'resolved', cause: 'shrinkage', note: 'İki sayımda da aynı çıktı; hasarlı iade kaydı bulunamadı.', openedAt: day(-3), resolvedAt: day(-2), resolvedBy: 'Demo Kullanıcı 5', adjusted: true },
    { id: 'var-05', taskId: 'tsk-05', skuId: 'sku-04', difference: 6, value: 5_220, status: 'resolved', cause: 'pending', note: 'Mal kabul kaydı sayımdan sonra işlenmiş; stok doğru, fark zamanlamadan.', openedAt: day(-5), resolvedAt: day(-4), resolvedBy: 'Demo Kullanıcı 5', adjusted: false },
    { id: 'var-06', taskId: 'tsk-06', skuId: 'sku-06', difference: 14, value: 7_980, status: 'resolved', cause: 'location', note: 'Ürün B-12 yerine B-21 gözünde bulundu; lokasyon düzeltildi, miktar değişmedi.', openedAt: day(-6), resolvedAt: day(-5), resolvedBy: 'Demo Kullanıcı 11', adjusted: false },
    { id: 'var-07', taskId: 'tsk-07', skuId: 'sku-02', difference: 4, value: 2_140, status: 'resolved', cause: 'recount', note: 'İkinci sayımda fark kapandı; ilk sayımda raf gözü atlanmış.', openedAt: day(-7), resolvedAt: day(-7), resolvedBy: 'Demo Kullanıcı 11', adjusted: false },
    { id: 'var-08', taskId: 'tsk-08', skuId: 'sku-08', difference: 9, value: 1_460, status: 'resolved', cause: 'systemError', note: 'Birim dönüşümü koli yerine adet girilmiş; kayıt düzeltildi.', openedAt: day(-9), resolvedAt: day(-8), resolvedBy: 'Demo Kullanıcı 5', adjusted: true }
  ],

  pending: [
    { id: 'pnd-01', skuId: 'sku-03', kind: 'receipt', quantity: 3, reference: 'MK-2026-00814', createdAt: day(-1), note: 'Mal kabul yapıldı, depo girişi henüz işlenmedi.' },
    { id: 'pnd-02', skuId: 'sku-08', kind: 'issue', quantity: 12, reference: 'SV-2026-04120', createdAt: day(0), note: 'Sevk irsaliyesi kesildi, stok düşümü bekliyor.' }
  ],

  ledger: [
    { id: 'lg-01', skuId: 'sku-01', type: 'recount', title: 'Yeniden sayım tamamlandı', detail: 'HM-4021 · ikinci sayım 146 adet, ilk sayımla aynı.', occurredAt: day(-2), actor: 'Demo Kullanıcı 5' },
    { id: 'lg-02', skuId: 'sku-01', type: 'adjustment', title: 'Fark kayıp olarak kapatıldı', detail: '2 adet · ₺3.680 stoktan düşüldü.', occurredAt: day(-2), actor: 'Demo Kullanıcı 5' },
    { id: 'lg-03', skuId: 'sku-07', type: 'count', title: 'Sayım kaydedildi', detail: 'AM-9102 · 4.742 adet sayıldı, sistemde 4.800.', occurredAt: day(-2), actor: 'Demo Kullanıcı 5' },
    { id: 'lg-04', skuId: 'sku-03', type: 'count', title: 'Sayım kaydedildi', detail: 'EL-2210 · 19 adet sayıldı, sistemde 22.', occurredAt: day(-1), actor: 'Demo Kullanıcı 2' },
    { id: 'lg-05', skuId: 'sku-05', type: 'count', title: 'Sayım kaydedildi', detail: 'SR-7710 · 33 kova sayıldı, sistemde 36.', occurredAt: day(-1), actor: 'Demo Kullanıcı 2' }
  ],

  lastUpdated: new Date().toISOString()
})
