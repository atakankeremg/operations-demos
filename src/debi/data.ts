/**
 * Debi — sentetik tohum veri.
 * Tarihler senaryo gününe göre yazıldı; store açılışta bugüne kaydırır.
 * Şebeke, ekip ve kayıtlar uydurmadır.
 */

import type { Bilingual, DebiState } from './types'

export const SCENARIO_DATE = '2026-10-15'

const pad = (value: number) => String(value).padStart(2, '0')

/** Senaryo gününe göre gün ofseti → 'YYYY-MM-DD' */
export const day = (offset: number) => {
  const date = new Date(`${SCENARIO_DATE}T12:00`)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Gün ofseti + saat → 'YYYY-MM-DDTHH:mm' (yerel) */
const at = (offset: number, clock: string) => `${day(offset)}T${clock}`

/** Mahalle adı iki dilde de aynı yazılır */
const same = (value: string): Bilingual => ({ TR: value, EN: value })

const OPERATOR: Bilingual = { TR: 'Operatör', EN: 'Operator' }
const SUPERVISOR: Bilingual = { TR: 'Vardiya amiri', EN: 'Shift supervisor' }
const FIELD: Bilingual = { TR: 'Saha ekibi', EN: 'Field crew' }

/* Yerleşim elle kurgulandı: depo solda yüksekte, ana hat aşağı iner,
   dört mahalle bölgesine dağılır. Koordinatlar yüzde (0–100). */
export const createDebiSeed = (): DebiState => ({
  networkName: { TR: 'Körfez İçme Suyu Şebekesi', EN: 'Körfez Drinking Water Network' },
  baseSupplied: 40_200,
  nodes: [
    { id: 'rsv', label: { TR: 'Ana depo', EN: 'Main reservoir' }, kind: 'reservoir', x: 6, y: 22, pressure: 6.8, demand: 0 },
    { id: 'pmp', label: { TR: 'Terfi merkezi', EN: 'Pump station' }, kind: 'pump', x: 26, y: 22, pressure: 6.2, demand: 0 },
    { id: 'jn1', label: { TR: 'Kuzey ayrımı', EN: 'North junction' }, kind: 'junction', x: 50, y: 16, pressure: 5.4, demand: 0 },
    { id: 'jn2', label: { TR: 'Merkez ayrımı', EN: 'Central junction' }, kind: 'junction', x: 50, y: 48, pressure: 5.1, demand: 0 },
    { id: 'dsa', label: same('Bostanlı'), kind: 'district', x: 88, y: 10, pressure: 4.6, demand: 11_200, households: 4_180, targetPressure: 4.5, minPressure: 3.8 },
    { id: 'dsb', label: same('Alaybey'), kind: 'district', x: 88, y: 32, pressure: 4.1, demand: 9_400, households: 3_640, targetPressure: 4.2, minPressure: 3.6 },
    { id: 'dsc', label: same('Mavişehir'), kind: 'district', x: 88, y: 58, pressure: 3.3, demand: 10_600, households: 5_120, targetPressure: 4.0, minPressure: 3.4 },
    { id: 'dsd', label: same('Şemikler'), kind: 'district', x: 88, y: 82, pressure: 3.9, demand: 5_700, households: 3_050, targetPressure: 4.0, minPressure: 3.4 }
  ],
  pipes: [
    { id: 'p-01', from: 'rsv', to: 'pmp', diameter: 600, flow: 1_780, valve: false, material: { TR: 'Çelik', EN: 'Steel' }, laidYear: 2008 },
    { id: 'p-02', from: 'pmp', to: 'jn1', diameter: 500, flow: 860, valve: true, material: { TR: 'Düktil font', EN: 'Ductile iron' }, laidYear: 2011 },
    { id: 'p-03', from: 'pmp', to: 'jn2', diameter: 500, flow: 920, valve: true, material: { TR: 'Düktil font', EN: 'Ductile iron' }, laidYear: 2011 },
    { id: 'p-04', from: 'jn1', to: 'dsa', diameter: 300, flow: 470, valve: true, material: same('HDPE'), laidYear: 2016 },
    { id: 'p-05', from: 'jn1', to: 'dsb', diameter: 300, flow: 390, valve: true, material: same('HDPE'), laidYear: 2016 },
    { id: 'p-06', from: 'jn2', to: 'dsc', diameter: 400, flow: 530, valve: true, material: { TR: 'Asbestli çimento', EN: 'Asbestos cement' }, laidYear: 1994 },
    { id: 'p-07', from: 'jn2', to: 'dsd', diameter: 300, flow: 330, valve: true, material: same('HDPE'), laidYear: 2018 }
  ],
  crews: [
    { id: 'crew-a', name: { TR: 'Saha Ekibi A', EN: 'Field Crew A' } },
    { id: 'crew-b', name: { TR: 'Saha Ekibi B', EN: 'Field Crew B' } },
    { id: 'crew-c', name: { TR: 'Saha Ekibi C', EN: 'Field Crew C' } },
    { id: 'crew-x', name: { TR: 'Yüklenici – Kuzey', EN: 'Contractor – North' } }
  ],
  leaks: [
    {
      id: 'lk-01', pipeId: 'p-06', reportedAt: at(0, '03:40'), severity: 'critical', status: 'open', source: 'nightFlow',
      title: { TR: 'Gece debisi beklenenin üzerinde', EN: 'Night flow above expected' },
      note: {
        TR: 'Mavişehir hattında 02:00–04:00 minimum gece debisi 62 m³/sa; bölge tabanı 18 m³/sa. 1994 döşemesi asbestli çimento hat.',
        EN: 'Minimum night flow on the Mavişehir line between 02:00 and 04:00 is 62 m³/h; the zone baseline is 18 m³/h. Asbestos cement line laid in 1994.'
      },
      nightFlow: 62, lossPerDay: 1_040
    },
    {
      id: 'lk-11', pipeId: 'p-05', reportedAt: at(0, '07:05'), severity: 'watch', status: 'open', source: 'nightFlow',
      title: { TR: 'Gece debisi hafif yükseldi', EN: 'Night flow slightly up' },
      note: {
        TR: 'Alaybey hattında üç gecedir 14 → 17 m³/sa; onarılan bileziğin çevresi tekrar kontrol edilmeli.',
        EN: 'Alaybey line rose from 14 to 17 m³/h over three nights; the area around the repaired collar should be rechecked.'
      },
      nightFlow: 17, lossPerDay: 70
    },
    {
      id: 'lk-10', pipeId: 'p-07', reportedAt: at(-1, '22:50'), severity: 'high', status: 'repairing', source: 'field',
      title: { TR: 'Yol kenarında yüzey sızıntısı', EN: 'Surface leak at the roadside' },
      note: {
        TR: 'Şemikler girişinde kaldırım altından su çıkıyor; 300 mm HDPE hatta kaynak ek yerinden sızıntı. Hat izole edildi, ekip sahada.',
        EN: 'Water surfacing under the pavement at the Şemikler entrance; leak at a weld joint on the 300 mm HDPE line. Line isolated, crew on site.'
      },
      nightFlow: 38, lossPerDay: 460, isolatedAt: at(-1, '23:10'), repairId: 'rp-02'
    },
    {
      id: 'lk-04', pipeId: 'p-04', reportedAt: at(-1, '16:25'), severity: 'high', status: 'open', source: 'complaint',
      title: { TR: 'Abone şikâyeti: kaldırımda su birikintisi', EN: 'Customer complaint: pooling on the pavement' },
      note: {
        TR: 'Bostanlı hattı üzerinde üç abone aynı noktayı bildirdi; gece debisi 31 m³/sa ile tabanın 12 üzerinde.',
        EN: 'Three customers reported the same spot on the Bostanlı line; night flow at 31 m³/h is 12 above baseline.'
      },
      nightFlow: 31, lossPerDay: 310
    },
    {
      id: 'lk-03', pipeId: 'p-02', reportedAt: at(-1, '11:10'), severity: 'watch', status: 'open', source: 'pressure',
      title: { TR: 'Terfi sonrası basınç salınımı', EN: 'Pressure oscillation after the pump station' },
      note: {
        TR: 'Kuzey ana hattında basınç 0,4 bar salınıyor; vana kısmi kapalı ya da hava cebi olabilir.',
        EN: 'Pressure on the north trunk oscillates by 0.4 bar; a partially closed valve or an air pocket is possible.'
      },
      nightFlow: 24, lossPerDay: 140
    },
    {
      id: 'lk-06', pipeId: 'p-03', reportedAt: at(-2, '05:15'), severity: 'watch', status: 'repairing', source: 'pressure',
      title: { TR: 'Merkez ana hattında basınç sapması', EN: 'Pressure drift on the central trunk' },
      note: {
        TR: 'Merkez ayrımında basınç bir haftada 5,4 → 5,1 bar; tüketim artışıyla açıklanmıyor. Akustik dinleme için yüklenici planlandı; hat kapatılmadan çalışılacak.',
        EN: 'Pressure at the central junction fell from 5.4 to 5.1 bar in a week; demand growth does not explain it. Contractor scheduled for an acoustic survey; the line stays in service.'
      },
      nightFlow: 21, lossPerDay: 90, repairId: 'rp-05'
    },
    {
      id: 'lk-05', pipeId: 'p-05', reportedAt: at(-4, '09:30'), severity: 'high', status: 'repaired', source: 'field',
      title: { TR: 'Servis hattı bileziği sızdırıyor', EN: 'Service line collar leaking' },
      note: {
        TR: 'Alaybey 150 mm servis bağlantısında bilezik sızıntısı; saha ekibi bileziği değiştirdi.',
        EN: 'Collar leak at the Alaybey 150 mm service connection; the field crew replaced the collar.'
      },
      nightFlow: 29, lossPerDay: 290, isolatedAt: at(-4, '10:05'), repairedAt: at(-3, '15:20'), actualLoss: 270,
      repairNote: 'Bilezik ve conta değiştirildi, hat 30 dk yıkandı.', repairId: 'rp-01'
    },
    {
      id: 'lk-07', pipeId: 'p-06', reportedAt: at(-9, '04:10'), severity: 'high', status: 'repaired', source: 'nightFlow',
      title: { TR: 'Gece debisi iki katına çıktı', EN: 'Night flow doubled' },
      note: {
        TR: 'Mavişehir hattında 18 → 36 m³/sa; akustik dinleme ile 1994 hattında çatlak bulundu, manşon takıldı.',
        EN: 'Mavişehir line rose from 18 to 36 m³/h; acoustic survey found a crack on the 1994 line, a sleeve was fitted.'
      },
      nightFlow: 36, lossPerDay: 430, isolatedAt: at(-9, '08:40'), repairedAt: at(-8, '17:00'), actualLoss: 410,
      repairNote: 'Tamir manşonu takıldı; hat yaşına göre yenileme önerildi.', repairId: 'rp-03'
    },
    {
      id: 'lk-08', pipeId: 'p-01', reportedAt: at(-14, '06:00'), severity: 'watch', status: 'repaired', source: 'nightFlow',
      title: { TR: 'Depo çıkışı debimetre sapması', EN: 'Reservoir outlet meter drift' },
      note: {
        TR: 'Depo çıkış debimetresi bölge toplamından %2 fazla okuyordu; kalibrasyon sonrası fark kapandı.',
        EN: 'The reservoir outlet meter read 2% above the zone total; the gap closed after calibration.'
      },
      nightFlow: 0, lossPerDay: 60, repairedAt: at(-12, '11:30'), actualLoss: 0,
      repairNote: 'Debimetre kalibre edildi; gerçek kayıp yok.'
    },
    {
      id: 'lk-09', pipeId: 'p-04', reportedAt: at(-21, '01:20'), severity: 'critical', status: 'repaired', source: 'field',
      title: { TR: 'Ana boru patlağı', EN: 'Main burst' },
      note: {
        TR: 'Bostanlı hattında 300 mm boru boyuna çatladı; vana kapatıldı, 6 m boru değiştirildi.',
        EN: 'The 300 mm Bostanlı line split lengthwise; valve closed, 6 m of pipe replaced.'
      },
      nightFlow: 95, lossPerDay: 880, isolatedAt: at(-21, '01:35'), repairedAt: at(-20, '19:45'), actualLoss: 920,
      repairNote: '6 m HDPE boru değiştirildi, yol kaplaması onarıldı.', repairId: 'rp-04'
    },
    {
      id: 'lk-02', pipeId: 'p-03', reportedAt: at(-27, '03:05'), severity: 'watch', status: 'repaired', source: 'nightFlow',
      title: { TR: 'Merkez hattında gece debisi artışı', EN: 'Night flow increase on the central trunk' },
      note: {
        TR: 'Merkez ana hattında 19 → 23 m³/sa; vana salmastrasından sızıntı bulunup sıkıldı.',
        EN: 'Central trunk rose from 19 to 23 m³/h; a leaking valve gland was found and tightened.'
      },
      nightFlow: 23, lossPerDay: 80, repairedAt: at(-26, '14:10'), actualLoss: 70,
      repairNote: 'Vana salmastrası sıkıldı.'
    }
  ],
  repairs: [
    { id: 'rp-05', number: 'İE-2042', leakId: 'lk-06', pipeId: 'p-03', crewId: 'crew-x', plannedDate: day(1), status: 'planned', createdAt: at(0, '08:15') },
    { id: 'rp-02', number: 'İE-2041', leakId: 'lk-10', pipeId: 'p-07', crewId: 'crew-a', plannedDate: day(0), status: 'onsite', createdAt: at(-1, '23:30'), onsiteAt: at(0, '06:45') },
    { id: 'rp-01', number: 'İE-2037', leakId: 'lk-05', pipeId: 'p-05', crewId: 'crew-b', plannedDate: day(-3), status: 'done', createdAt: at(-4, '10:20'), onsiteAt: at(-3, '08:30'), doneAt: at(-3, '15:20') },
    { id: 'rp-03', number: 'İE-2029', leakId: 'lk-07', pipeId: 'p-06', crewId: 'crew-c', plannedDate: day(-8), status: 'done', createdAt: at(-9, '09:00'), onsiteAt: at(-8, '08:10'), doneAt: at(-8, '17:00') },
    { id: 'rp-04', number: 'İE-2012', leakId: 'lk-09', pipeId: 'p-04', crewId: 'crew-a', plannedDate: day(-21), status: 'done', createdAt: at(-21, '01:50'), onsiteAt: at(-21, '03:05'), doneAt: at(-20, '19:45') }
  ],
  readings: [
    ...series('dsa', [4.7, 4.6, 4.6, 4.5, 4.5, 4.6, 4.6], [17, 18, 18, 19, 21, 29, 31]),
    ...series('dsb', [4.2, 4.1, 4.1, 4.0, 4.2, 4.2, 4.1], [15, 15, 14, 14, 15, 16, 17]),
    ...series('dsc', [4.0, 3.9, 3.8, 3.7, 3.6, 3.4, 3.3], [19, 22, 27, 33, 41, 54, 62]),
    ...series('dsd', [4.0, 4.0, 3.9, 3.9, 3.9, 3.8, 3.7], [9, 10, 10, 11, 12, 19, 38], -1)
  ],
  closedValves: ['p-07'],
  audit: [
    { id: 'au-13', at: at(0, '08:15'), actor: SUPERVISOR, kind: 'repair', pipeId: 'p-03', leakId: 'lk-06', title: { TR: 'Ekip atandı', EN: 'Crew assigned' }, detail: { TR: 'İE-2042 · Yüklenici – Kuzey · yarın · hat kapatılmadan', EN: 'İE-2042 · Contractor – North · tomorrow · line stays in service' } },
    { id: 'au-12', at: at(0, '07:05'), actor: OPERATOR, kind: 'leak', pipeId: 'p-05', leakId: 'lk-11', title: { TR: 'Kayıp kaydı açıldı', EN: 'Loss record opened' }, detail: { TR: 'P-05 · izlemede · 70 m³/gün', EN: 'P-05 · watch · 70 m³/day' } },
    { id: 'au-11', at: at(0, '06:45'), actor: FIELD, kind: 'repair', pipeId: 'p-07', leakId: 'lk-10', title: { TR: 'Ekip sahaya ulaştı', EN: 'Crew arrived on site' }, detail: { TR: 'İE-2041 · Saha Ekibi A', EN: 'İE-2041 · Field Crew A' } },
    { id: 'au-10', at: at(0, '03:40'), actor: OPERATOR, kind: 'leak', pipeId: 'p-06', leakId: 'lk-01', title: { TR: 'Kayıp kaydı açıldı', EN: 'Loss record opened' }, detail: { TR: 'P-06 · kritik · 1.040 m³/gün', EN: 'P-06 · critical · 1,040 m³/day' } },
    { id: 'au-09', at: at(-1, '23:30'), actor: SUPERVISOR, kind: 'repair', pipeId: 'p-07', leakId: 'lk-10', title: { TR: 'Ekip atandı', EN: 'Crew assigned' }, detail: { TR: 'İE-2041 · Saha Ekibi A · bugün', EN: 'İE-2041 · Field Crew A · today' } },
    { id: 'au-08', at: at(-1, '23:10'), actor: OPERATOR, kind: 'valve', pipeId: 'p-07', leakId: 'lk-10', title: { TR: 'Vana kapatıldı', EN: 'Valve closed' }, detail: { TR: 'P-07 · Şemikler beslemesi kesildi (3.050 abone)', EN: 'P-07 · Şemikler supply cut (3,050 households)' } },
    { id: 'au-07', at: at(-1, '22:50'), actor: FIELD, kind: 'leak', pipeId: 'p-07', leakId: 'lk-10', title: { TR: 'Kayıp kaydı açıldı', EN: 'Loss record opened' }, detail: { TR: 'P-07 · yüksek · saha bildirimi', EN: 'P-07 · high · field report' } },
    { id: 'au-06', at: at(-1, '16:25'), actor: OPERATOR, kind: 'leak', pipeId: 'p-04', leakId: 'lk-04', title: { TR: 'Kayıp kaydı açıldı', EN: 'Loss record opened' }, detail: { TR: 'P-04 · yüksek · abone şikâyeti', EN: 'P-04 · high · customer complaint' } },
    { id: 'au-05', at: at(-1, '11:10'), actor: OPERATOR, kind: 'leak', pipeId: 'p-02', leakId: 'lk-03', title: { TR: 'Kayıp kaydı açıldı', EN: 'Loss record opened' }, detail: { TR: 'P-02 · izlemede · basınç sapması', EN: 'P-02 · watch · pressure drift' } },
    { id: 'au-04', at: at(-3, '15:25'), actor: OPERATOR, kind: 'valve', pipeId: 'p-05', leakId: 'lk-05', title: { TR: 'Vana açıldı', EN: 'Valve opened' }, detail: { TR: 'P-05 · Alaybey yeniden beslendi', EN: 'P-05 · Alaybey supply restored' } },
    { id: 'au-03', at: at(-3, '15:20'), actor: FIELD, kind: 'repair', pipeId: 'p-05', leakId: 'lk-05', title: { TR: 'Onarım tamamlandı', EN: 'Repair completed' }, detail: { TR: 'İE-2037 · gerçek kayıp 270 m³/gün', EN: 'İE-2037 · actual loss 270 m³/day' } },
    { id: 'au-02', at: at(-4, '10:20'), actor: SUPERVISOR, kind: 'repair', pipeId: 'p-05', leakId: 'lk-05', title: { TR: 'Ekip atandı', EN: 'Crew assigned' }, detail: { TR: 'İE-2037 · Saha Ekibi B', EN: 'İE-2037 · Field Crew B' } },
    { id: 'au-01', at: at(-4, '10:05'), actor: OPERATOR, kind: 'valve', pipeId: 'p-05', leakId: 'lk-05', title: { TR: 'Vana kapatıldı', EN: 'Valve closed' }, detail: { TR: 'P-05 · Alaybey beslemesi kesildi (3.640 abone)', EN: 'P-05 · Alaybey supply cut (3,640 households)' } }
  ],
  lastUpdated: at(0, '08:15')
})

/** Bölge için yedi günlük gece ölçümü (03:00); son ölçüm `endOffset` günündedir */
function series(zoneId: string, pressures: number[], flows: number[], endOffset = 0) {
  return pressures.map((pressure, index) => {
    const offset = endOffset - (pressures.length - 1 - index)
    return { id: `rd-${zoneId}-${index}`, zoneId, at: at(offset, '03:00'), pressure, nightFlow: flows[index] }
  })
}
