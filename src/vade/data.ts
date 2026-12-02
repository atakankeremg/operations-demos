/**
 * Vade — sentetik tohum veri.
 *
 * Tarihler senaryo gününe (SCENARIO_DATE) göre yazıldı; store açılışta hepsini
 * bugüne kaydırır, böylece yaşlandırma ve gecikme gün sayıları her zaman güncel.
 * Firma adları uydurmadır, gerçek bir müşteriye karşılık gelmez.
 */

import type { VadeState } from './types'

export const SCENARIO_DATE = '2026-09-26'

/** Senaryo gününe göre gün ekler/çıkarır */
const day = (offset: number) => {
  const date = new Date(SCENARIO_DATE)
  date.setDate(date.getDate() + offset)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const createVadeSeed = (): VadeState => ({
  monthlyRevenue: [7_180_000, 6_940_000, 7_620_000, 8_050_000, 7_410_000, 7_880_000, 8_340_000, 7_960_000, 8_520_000, 8_110_000, 8_740_000, 9_060_000],

  customers: [
    { id: 'cus-01', code: 'CR-1042', name: 'Demo Tekstil A.Ş.', city: 'Bursa', segment: 'key', creditLimit: 4_500_000, termDays: 60, owner: 'Demo Kullanıcı 3' },
    { id: 'cus-02', code: 'CR-1088', name: 'Demo Metal İşleme Ltd. Şti.', city: 'İzmir', segment: 'standard', creditLimit: 1_800_000, termDays: 45, owner: 'Demo Kullanıcı 4' },
    { id: 'cus-03', code: 'CR-1114', name: 'Demo Yapı Market A.Ş.', city: 'Ankara', segment: 'watch', creditLimit: 900_000, termDays: 30, owner: 'Demo Kullanıcı 3' },
    { id: 'cus-04', code: 'CR-1156', name: 'Demo Gıda Dağıtım Ltd. Şti.', city: 'Edirne', segment: 'standard', creditLimit: 1_250_000, termDays: 45, owner: 'Demo Kullanıcı 6' },
    { id: 'cus-05', code: 'CR-1203', name: 'Demo Lojistik A.Ş.', city: 'Mersin', segment: 'key', creditLimit: 3_200_000, termDays: 60, owner: 'Demo Kullanıcı 4' },
    { id: 'cus-06', code: 'CR-1247', name: 'Demo Koli Ltd. Şti.', city: 'Samsun', segment: 'watch', creditLimit: 650_000, termDays: 30, owner: 'Demo Kullanıcı 6' },
    { id: 'cus-07', code: 'CR-1290', name: 'Demo Yan Sanayi A.Ş.', city: 'Konya', segment: 'standard', creditLimit: 2_100_000, termDays: 45, owner: 'Demo Kullanıcı 3' },
    { id: 'cus-08', code: 'CR-1318', name: 'Demo Kimya Ltd. Şti.', city: 'Gaziantep', segment: 'standard', creditLimit: 1_400_000, termDays: 45, owner: 'Demo Kullanıcı 4' }
  ],

  invoices: [
    // Demo Tekstil — büyük, düzenli ödeyen; bir faturası yeni vadesi geçmiş
    { id: 'inv-1001', number: 'FT-2026-004881', customerId: 'cus-01', issuedAt: day(-96), dueAt: day(-36), amount: 1_240_000, paid: 1_240_000, settledAt: day(-33), paidLateDays: 3 },
    { id: 'inv-1002', number: 'FT-2026-005017', customerId: 'cus-01', issuedAt: day(-71), dueAt: day(-11), amount: 980_000, paid: 980_000, settledAt: day(-9), paidLateDays: 2 },
    { id: 'inv-1003', number: 'FT-2026-005194', customerId: 'cus-01', issuedAt: day(-64), dueAt: day(-4), amount: 1_460_000, paid: 0 },
    { id: 'inv-1004', number: 'FT-2026-005362', customerId: 'cus-01', issuedAt: day(-22), dueAt: day(38), amount: 1_105_000, paid: 0 },

    // Ege Metal — kısmi tahsilat, orta gecikme
    { id: 'inv-1010', number: 'FT-2026-004903', customerId: 'cus-02', issuedAt: day(-104), dueAt: day(-59), amount: 420_000, paid: 420_000, settledAt: day(-41), paidLateDays: 18 },
    { id: 'inv-1011', number: 'FT-2026-005088', customerId: 'cus-02', issuedAt: day(-78), dueAt: day(-33), amount: 615_000, paid: 300_000 },
    { id: 'inv-1012', number: 'FT-2026-005271', customerId: 'cus-02', issuedAt: day(-40), dueAt: day(5), amount: 288_000, paid: 0 },

    // Demo Yapı Market — izlemede; ağır gecikme ve kırılmış söz
    { id: 'inv-1020', number: 'FT-2026-004712', customerId: 'cus-03', issuedAt: day(-141), dueAt: day(-111), amount: 262_000, paid: 0 },
    { id: 'inv-1021', number: 'FT-2026-004865', customerId: 'cus-03', issuedAt: day(-118), dueAt: day(-88), amount: 348_000, paid: 120_000 },
    { id: 'inv-1022', number: 'FT-2026-005041', customerId: 'cus-03', issuedAt: day(-86), dueAt: day(-56), amount: 196_000, paid: 0 },
    { id: 'inv-1023', number: 'FT-2026-005305', customerId: 'cus-03', issuedAt: day(-31), dueAt: day(-1), amount: 154_000, paid: 0 },

    // Demo Gıda Sistemleri — itiraz nedeniyle bloke bir fatura
    { id: 'inv-1030', number: 'FT-2026-005112', customerId: 'cus-04', issuedAt: day(-73), dueAt: day(-28), amount: 512_000, paid: 0 },
    { id: 'inv-1031', number: 'FT-2026-005248', customerId: 'cus-04', issuedAt: day(-46), dueAt: day(-1), amount: 337_000, paid: 337_000, settledAt: day(-2), paidLateDays: 0 },
    { id: 'inv-1032', number: 'FT-2026-005398', customerId: 'cus-04', issuedAt: day(-15), dueAt: day(30), amount: 274_000, paid: 0 },

    // Demo Lojistik — büyük, temiz ödeyen
    { id: 'inv-1040', number: 'FT-2026-004958', customerId: 'cus-05', issuedAt: day(-92), dueAt: day(-32), amount: 1_680_000, paid: 1_680_000, settledAt: day(-34), paidLateDays: 0 },
    { id: 'inv-1041', number: 'FT-2026-005226', customerId: 'cus-05', issuedAt: day(-52), dueAt: day(8), amount: 1_320_000, paid: 0 },
    { id: 'inv-1042', number: 'FT-2026-005411', customerId: 'cus-05', issuedAt: day(-11), dueAt: day(49), amount: 940_000, paid: 0 },

    // Demo Koli — küçük ama limitini zorluyor
    { id: 'inv-1050', number: 'FT-2026-005064', customerId: 'cus-06', issuedAt: day(-82), dueAt: day(-52), amount: 218_000, paid: 0 },
    { id: 'inv-1051', number: 'FT-2026-005283', customerId: 'cus-06', issuedAt: day(-37), dueAt: day(-7), amount: 186_000, paid: 0 },
    { id: 'inv-1052', number: 'FT-2026-005387', customerId: 'cus-06', issuedAt: day(-18), dueAt: day(12), amount: 142_000, paid: 0 },

    // Demo Yan Sanayi — düzenli
    { id: 'inv-1060', number: 'FT-2026-005029', customerId: 'cus-07', issuedAt: day(-88), dueAt: day(-43), amount: 760_000, paid: 760_000, settledAt: day(-40), paidLateDays: 3 },
    { id: 'inv-1061', number: 'FT-2026-005301', customerId: 'cus-07', issuedAt: day(-33), dueAt: day(12), amount: 845_000, paid: 0 },

    // Demo Kimya — yeni vadesi geçmiş
    { id: 'inv-1070', number: 'FT-2026-005166', customerId: 'cus-08', issuedAt: day(-67), dueAt: day(-22), amount: 478_000, paid: 0 },
    { id: 'inv-1071', number: 'FT-2026-005376', customerId: 'cus-08', issuedAt: day(-21), dueAt: day(24), amount: 392_000, paid: 0 }
  ],

  promises: [
    { id: 'prm-01', customerId: 'cus-03', invoiceId: 'inv-1020', promisedFor: day(-24), amount: 262_000, status: 'broken', createdAt: day(-45), createdBy: 'Demo Kullanıcı 3', note: 'Tahsilat görüşmesinde sözlü taahhüt alındı.' },
    { id: 'prm-02', customerId: 'cus-03', invoiceId: 'inv-1021', promisedFor: day(-6), amount: 228_000, status: 'broken', createdAt: day(-20), createdBy: 'Demo Kullanıcı 3', note: 'İkinci taahhüt; kısmi ödeme sonrası kalan bakiye için.' },
    { id: 'prm-03', customerId: 'cus-02', invoiceId: 'inv-1011', promisedFor: day(4), amount: 315_000, status: 'open', createdAt: day(-8), createdBy: 'Demo Kullanıcı 4', note: 'Kalan bakiye için hafta sonuna kadar havale sözü.' },
    { id: 'prm-04', customerId: 'cus-06', invoiceId: 'inv-1050', promisedFor: day(-2), amount: 218_000, status: 'open', createdAt: day(-16), createdBy: 'Demo Kullanıcı 6', note: 'Vade günü geçti, ödeme henüz görünmüyor.' },
    { id: 'prm-05', customerId: 'cus-08', invoiceId: 'inv-1070', promisedFor: day(7), amount: 478_000, status: 'open', createdAt: day(-3), createdBy: 'Demo Kullanıcı 4', note: 'Ay sonu tahsilat programına alındı.' },
    { id: 'prm-06', customerId: 'cus-04', invoiceId: 'inv-1031', promisedFor: day(-3), amount: 337_000, status: 'kept', createdAt: day(-12), createdBy: 'Demo Kullanıcı 6', note: 'Söz verilen tarihte ödendi.' }
  ],

  disputes: [
    { id: 'dsp-01', invoiceId: 'inv-1030', customerId: 'cus-04', reason: 'Eksik teslimat', detail: 'İrsaliyede 240 koli görünüyor, müşteri 228 koli teslim aldığını bildirdi. Depo sayımı bekleniyor.', openedAt: day(-19), status: 'open', owner: 'Demo Kullanıcı 6', amount: 512_000 },
    { id: 'dsp-02', invoiceId: 'inv-1022', customerId: 'cus-03', reason: 'Fiyat farkı', detail: 'Sözleşmedeki kampanya fiyatı yerine liste fiyatı faturalanmış. Satış onayı bekleniyor.', openedAt: day(-34), status: 'open', owner: 'Demo Kullanıcı 3', amount: 196_000 }
  ],

  actions: [
    { id: 'act-01', customerId: 'cus-03', invoiceId: 'inv-1020', kind: 'call', note: 'Muhasebe müdürüyle görüşüldü, ödeme planı istendi.', occurredAt: day(-45), actor: 'Demo Kullanıcı 3', promiseId: 'prm-01' },
    { id: 'act-02', customerId: 'cus-03', invoiceId: 'inv-1020', kind: 'email', note: 'Yazılı hatırlatma gönderildi, taahhüt tarihi geçti.', occurredAt: day(-22), actor: 'Demo Kullanıcı 3' },
    { id: 'act-03', customerId: 'cus-02', invoiceId: 'inv-1011', kind: 'call', note: 'Kalan bakiye için havale sözü alındı.', occurredAt: day(-8), actor: 'Demo Kullanıcı 4', promiseId: 'prm-03' },
    { id: 'act-04', customerId: 'cus-06', invoiceId: 'inv-1050', kind: 'email', note: 'Vade hatırlatması ve ekstre gönderildi.', occurredAt: day(-16), actor: 'Demo Kullanıcı 6', promiseId: 'prm-04' },
    { id: 'act-05', customerId: 'cus-08', invoiceId: 'inv-1070', kind: 'call', note: 'Ay sonu ödeme programına alındığı teyit edildi.', occurredAt: day(-3), actor: 'Demo Kullanıcı 4', promiseId: 'prm-05' }
  ],

  ledger: [
    { id: 'lg-01', customerId: 'cus-03', type: 'promise', title: 'Ödeme sözü karşılanmadı', detail: 'FT-2026-004712 için verilen taahhüt tarihinde ödeme gelmedi.', occurredAt: day(-24), actor: 'Vade' },
    { id: 'lg-02', customerId: 'cus-04', type: 'dispute', title: 'Fatura itirazı açıldı', detail: 'FT-2026-005112 eksik teslimat gerekçesiyle itiraza konu edildi.', occurredAt: day(-19), actor: 'Demo Kullanıcı 6' },
    { id: 'lg-03', customerId: 'cus-02', type: 'payment', title: 'Kısmi tahsilat kaydedildi', detail: 'FT-2026-005088 için ₺300.000 havale işlendi.', occurredAt: day(-14), actor: 'Demo Kullanıcı 4' },
    { id: 'lg-04', customerId: 'cus-01', type: 'payment', title: 'Fatura kapandı', detail: 'FT-2026-005017 vadesinden 2 gün sonra tahsil edildi.', occurredAt: day(-9), actor: 'Vade' },
    { id: 'lg-05', customerId: 'cus-04', type: 'payment', title: 'Söz verilen tarihte ödendi', detail: 'FT-2026-005248 taahhüt gününde kapandı.', occurredAt: day(-2), actor: 'Vade' }
  ],

  lastUpdated: new Date().toISOString()
})
