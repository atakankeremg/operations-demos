/**
 * Marj — sentetik tohum veri.
 * Tarihler senaryo gününe göre yazıldı; store açılışta bugüne kaydırır.
 * Firma ve ürün adları uydurmadır.
 */

import type { MarjState } from './types'

export const SCENARIO_DATE = '2026-09-27'

const day = (offset: number) => {
  const date = new Date(SCENARIO_DATE)
  date.setDate(date.getDate() + offset)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const createMarjSeed = (): MarjState => ({
  products: [
    { id: 'prd-01', code: 'SRV-1200', name: 'Servo tahrik ünitesi 12 kW', family: 'Tahrik', unit: 'adet', listPrice: 184_000, unitCost: 121_000, floorMargin: 18 },
    { id: 'prd-02', code: 'SRV-0800', name: 'Servo tahrik ünitesi 8 kW', family: 'Tahrik', unit: 'adet', listPrice: 142_000, unitCost: 96_500, floorMargin: 18 },
    { id: 'prd-03', code: 'PLC-4400', name: 'Kontrol paneli PLC 4400', family: 'Kontrol', unit: 'adet', listPrice: 268_000, unitCost: 154_000, floorMargin: 22 },
    { id: 'prd-04', code: 'HMI-1050', name: 'Operatör paneli 10"', family: 'Kontrol', unit: 'adet', listPrice: 74_000, unitCost: 41_500, floorMargin: 22 },
    { id: 'prd-05', code: 'CNV-3000', name: 'Modüler konveyör 3 m', family: 'Taşıma', unit: 'metre', listPrice: 52_000, unitCost: 39_800, floorMargin: 12 },
    { id: 'prd-06', code: 'SNS-0210', name: 'Lazer mesafe sensörü', family: 'Sensör', unit: 'adet', listPrice: 28_600, unitCost: 14_900, floorMargin: 28 },
    { id: 'prd-07', code: 'SRV-KIT', name: 'Devreye alma ve eğitim paketi', family: 'Hizmet', unit: 'gün', listPrice: 46_000, unitCost: 19_200, floorMargin: 35 },
    { id: 'prd-08', code: 'CBL-STD', name: 'Endüstriyel kablo seti', family: 'Sarf', unit: 'set', listPrice: 18_400, unitCost: 14_600, floorMargin: 10 }
  ],

  quotes: [
    // Onay bekleyen: bir kalem tabanın altında
    {
      id: 'qt-01', number: 'TKL-2026-00418', customer: 'Demo Otomotiv A.Ş.', segment: 'key', owner: 'Demo Kullanıcı 1',
      createdAt: day(-2), status: 'pendingApproval', freightCost: 38_000, approvals: [],
      lines: [
        { id: 'ln-01', productId: 'prd-03', quantity: 2, offeredPrice: 214_000 },
        { id: 'ln-02', productId: 'prd-01', quantity: 4, offeredPrice: 152_000 },
        { id: 'ln-03', productId: 'prd-08', quantity: 6, offeredPrice: 15_100 }
      ]
    },
    // Onay bekleyen: marj düşük ama taban üstünde
    {
      id: 'qt-02', number: 'TKL-2026-00421', customer: 'Demo Makine Ltd. Şti.', segment: 'standard', owner: 'Demo Kullanıcı 3',
      createdAt: day(-1), status: 'pendingApproval', freightCost: 14_500, approvals: [],
      lines: [
        { id: 'ln-04', productId: 'prd-02', quantity: 3, offeredPrice: 118_000 },
        { id: 'ln-05', productId: 'prd-04', quantity: 3, offeredPrice: 61_000 },
        { id: 'ln-06', productId: 'prd-06', quantity: 8, offeredPrice: 22_400 }
      ]
    },
    // Taslak
    {
      id: 'qt-03', number: 'TKL-2026-00425', customer: 'Demo Ambalaj A.Ş.', segment: 'new', owner: 'Demo Kullanıcı 1',
      createdAt: day(0), status: 'draft', freightCost: 9_800, approvals: [],
      lines: [
        { id: 'ln-07', productId: 'prd-05', quantity: 24, offeredPrice: 49_500 },
        { id: 'ln-08', productId: 'prd-07', quantity: 4, offeredPrice: 43_000 }
      ]
    },
    // Kazanılmış, sağlıklı marj
    {
      id: 'qt-04', number: 'TKL-2026-00392', customer: 'Demo Gıda Sistemleri A.Ş.', segment: 'key', owner: 'Demo Kullanıcı 3',
      createdAt: day(-24), status: 'won', closedAt: day(-12), freightCost: 22_000,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 3', at: day(-23) }],
      lines: [
        { id: 'ln-09', productId: 'prd-03', quantity: 1, offeredPrice: 252_000 },
        { id: 'ln-10', productId: 'prd-06', quantity: 12, offeredPrice: 26_800 },
        { id: 'ln-11', productId: 'prd-07', quantity: 6, offeredPrice: 44_500 }
      ]
    },
    // Kazanılmış, ağır indirimli
    {
      id: 'qt-05', number: 'TKL-2026-00377', customer: 'Demo Nakliye Ltd. Şti.', segment: 'standard', owner: 'Demo Kullanıcı 1',
      createdAt: day(-38), status: 'won', closedAt: day(-26), freightCost: 31_500,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 1', at: day(-37) }, { level: 'manager', by: 'Demo Kullanıcı 4', at: day(-36), note: 'Referans müşteri, stratejik giriş.' }],
      lines: [
        { id: 'ln-12', productId: 'prd-01', quantity: 6, offeredPrice: 141_000 },
        { id: 'ln-13', productId: 'prd-05', quantity: 40, offeredPrice: 45_800 }
      ]
    },
    // Kaybedilmiş, ağır indirime rağmen
    {
      id: 'qt-06', number: 'TKL-2026-00401', customer: 'Demo Döküm A.Ş.', segment: 'standard', owner: 'Demo Kullanıcı 3',
      createdAt: day(-19), status: 'lost', closedAt: day(-8), lostReason: 'Rakip teslim süresi kısa.', freightCost: 17_200,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 3', at: day(-18) }, { level: 'manager', by: 'Demo Kullanıcı 4', at: day(-17) }],
      lines: [
        { id: 'ln-14', productId: 'prd-02', quantity: 5, offeredPrice: 112_000 },
        { id: 'ln-15', productId: 'prd-04', quantity: 5, offeredPrice: 57_500 }
      ]
    },
    // Kaybedilmiş, liste fiyatına yakın
    {
      id: 'qt-07', number: 'TKL-2026-00408', customer: 'Demo Enerji Ltd. Şti.', segment: 'new', owner: 'Demo Kullanıcı 1',
      createdAt: day(-15), status: 'lost', closedAt: day(-5), lostReason: 'Bütçe ertelendi.', freightCost: 11_000,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 1', at: day(-14) }],
      lines: [
        { id: 'ln-16', productId: 'prd-04', quantity: 2, offeredPrice: 72_000 },
        { id: 'ln-17', productId: 'prd-06', quantity: 4, offeredPrice: 28_000 }
      ]
    },
    // Kazanılmış, liste fiyatına yakın
    {
      id: 'qt-08', number: 'TKL-2026-00365', customer: 'Demo Tarım Makine A.Ş.', segment: 'key', owner: 'Demo Kullanıcı 3',
      createdAt: day(-46), status: 'won', closedAt: day(-33), freightCost: 8_400,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 3', at: day(-45) }],
      lines: [
        { id: 'ln-18', productId: 'prd-06', quantity: 20, offeredPrice: 27_900 },
        { id: 'ln-19', productId: 'prd-07', quantity: 3, offeredPrice: 45_800 }
      ]
    },
    // Kaybedilmiş, ağır indirim
    {
      id: 'qt-09', number: 'TKL-2026-00384', customer: 'Demo Plastik Ltd. Şti.', segment: 'standard', owner: 'Demo Kullanıcı 1',
      createdAt: day(-32), status: 'lost', closedAt: day(-21), lostReason: 'Rakip teknik kapsamı genişletti.', freightCost: 19_600,
      approvals: [{ level: 'rep', by: 'Demo Kullanıcı 1', at: day(-31) }, { level: 'manager', by: 'Demo Kullanıcı 4', at: day(-30) }],
      lines: [
        { id: 'ln-20', productId: 'prd-01', quantity: 3, offeredPrice: 139_000 },
        { id: 'ln-21', productId: 'prd-08', quantity: 10, offeredPrice: 14_900 }
      ]
    }
  ],

  ledger: [
    { id: 'lg-01', quoteId: 'qt-01', type: 'created', title: 'Teklif oluşturuldu', detail: 'TKL-2026-00418 · Demo Otomotiv A.Ş.', occurredAt: day(-2), actor: 'Demo Kullanıcı 1', en: { title: 'Quote created' } },
    { id: 'lg-02', quoteId: 'qt-01', type: 'priced', title: 'Fiyat girildi, onaya düştü', detail: 'Bir kalem ürün tabanının altında kaldı.', occurredAt: day(-2), actor: 'Demo Kullanıcı 1', en: { title: 'Priced, sent for approval', detail: 'One line fell below its product floor.' } },
    { id: 'lg-03', quoteId: 'qt-02', type: 'created', title: 'Teklif oluşturuldu', detail: 'TKL-2026-00421 · Demo Makine Ltd. Şti.', occurredAt: day(-1), actor: 'Demo Kullanıcı 3', en: { title: 'Quote created' } },
    { id: 'lg-04', quoteId: 'qt-05', type: 'approval', title: 'Satış müdürü onayı', detail: 'Referans müşteri, stratejik giriş.', occurredAt: day(-36), actor: 'Demo Kullanıcı 4', en: { title: 'Sales manager approval', detail: 'Reference customer, strategic entry.' } },
    { id: 'lg-05', quoteId: 'qt-05', type: 'won', title: 'Teklif kazanıldı', detail: 'TKL-2026-00377 · sipariş açıldı.', occurredAt: day(-26), actor: 'Demo Kullanıcı 1', en: { title: 'Quote won', detail: 'TKL-2026-00377 · order opened.' } },
    { id: 'lg-06', quoteId: 'qt-06', type: 'lost', title: 'Teklif kaybedildi', detail: 'Rakip teslim süresi kısa.', occurredAt: day(-8), actor: 'Demo Kullanıcı 3', en: { title: 'Quote lost', detail: 'Competitor offered a shorter lead time.' } }
  ],

  lastUpdated: new Date().toISOString()
})
