import type { AuditEntry, FarmEvent, Turbine, WorkOrder, YelkovanState } from './types'

/** Tohum sahnenin günü; store açılışta bugüne kaydırır */
export const SCENARIO_DATE = '2026-08-14'
const D0 = SCENARIO_DATE
const D_1 = '2026-08-13'
const D_2 = '2026-08-12'
const D_3 = '2026-08-11'
const D2 = '2026-08-16'
const D4 = '2026-08-18'

/** Güç eğrisi: kesme 3 m/s, nominal 12 m/s, kapatma 25 m/s */
export const powerAt = (wind: number, rated: number) => {
  if (wind < 3 || wind >= 25) return 0
  if (wind >= 12) return rated
  const ratio = (wind - 3) / 9
  return Math.round(rated * ratio ** 3)
}

const turbine = (code: string, x: number, y: number, wind: number, overrides: Partial<Turbine> = {}): Turbine => ({
  id: `wtg-${code.toLowerCase()}`,
  code,
  x,
  y,
  status: 'running',
  rated: 3600,
  windSpeed: wind,
  nacelleDeg: 214 + (x - 50) * 0.22,
  gearboxTemp: Math.round((58 + wind * 0.9) * 10) / 10,
  vibration: Math.round((1.4 + wind * 0.07) * 10) / 10,
  availability: 97.4,
  commissioned: 2021,
  curtailPercent: 100,
  thresholds: { gearboxTemp: 83, vibration: 6 },
  notes: [],
  ...overrides
})

const seedTurbines = (): Turbine[] => [
  turbine('T01', 14, 20, 11.4, { availability: 96.1 }),
  turbine('T02', 31, 15, 11.9),
  turbine('T03', 47, 19, 12.4, {
    availability: 95.3,
    notes: [{ id: 'nt-3', at: `${D0}T01:25`, by: 'supervisor', text: 'Pitch sensörü değişti; ilk 24 saat açı sapması izlenecek.', en: 'Pitch sensor replaced; angle deviation to be watched for the first 24 hours.' }]
  }),
  turbine('T04', 63, 14, 12.8, { availability: 93.9 }),
  turbine('T05', 79, 21, 12.1, { availability: 98.2 }),
  turbine('T06', 20, 45, 10.8, { status: 'curtailed', curtailPercent: 45 }),
  turbine('T07', 38, 48, 11.2, { status: 'curtailed', curtailPercent: 45 }),
  turbine('T08', 56, 44, 11.6),
  turbine('T09', 73, 49, 11.0, { availability: 98.6 }),
  turbine('T10', 26, 72, 10.4, {
    status: 'fault',
    availability: 91.2,
    commissioned: 2020,
    gearboxTemp: 86.4,
    vibration: 7.8,
    notes: [
      { id: 'nt-1', at: `${D0}T05:20`, by: 'operator', text: 'Yağ soğutucu fanı sesli çalışıyor; sıcaklık 20 dakikada 79 → 86 °C.', en: 'Oil cooler fan running loud; temperature rose 79 → 86 °C in 20 minutes.' },
      { id: 'nt-2', at: `${D_2}T14:05`, by: 'planner', text: 'Son yağ analizi: demir partikülü sınırda. Bir sonraki serviste filtre değişimi.', en: 'Last oil analysis: iron particles at the limit. Filter change at the next service.' }
    ]
  }),
  turbine('T11', 45, 76, 10.9, { availability: 96.8 }),
  turbine('T12', 64, 71, 10.6, {
    status: 'maintenance',
    availability: 94.8,
    notes: [{ id: 'nt-4', at: `${D0}T06:05`, by: 'planner', text: 'Bakım ekibi A sahada; kule içi vinç kilitlendi.', en: 'Maintenance crew A on site; tower hoist locked out.' }]
  })
]

const event = (
  id: string,
  turbineId: string,
  kind: FarmEvent['kind'],
  startAt: string,
  endAt: string | undefined,
  energyLoss: number,
  title: string,
  detail: string,
  en: { title: string; detail: string },
  extra: Partial<FarmEvent> = {}
): FarmEvent => ({ id, turbineId, kind, status: endAt ? 'closed' : kind === 'resume' ? 'closed' : 'open', startAt, endAt, energyLoss, title, detail, en, ...extra })

const seedEvents = (): FarmEvent[] => [
  event('evt-01', 'wtg-t10', 'fault', `${D0}T05:12`, undefined, 6_840,
    'Dişli kutusu sıcaklık alarmı', 'Yağ sıcaklığı 86,4 °C — 83 °C eşiğini aştı. Türbin durduruldu, tork sınırlayıcı devrede.',
    { title: 'Gearbox temperature alarm', detail: 'Oil temperature 86.4 °C crossed the 83 °C threshold. Turbine stopped, torque limiter engaged.' }),
  event('evt-02', 'wtg-t06', 'curtailment', `${D0}T03:30`, undefined, 4_120,
    'Şebeke kısıtı başladı', 'İletim operatörü talimatı: saha çıkışı 32 MW ile sınırlandı. T06 nominalin %45’ine çekildi.',
    { title: 'Grid curtailment started', detail: 'TSO instruction: site export capped at 32 MW. T06 set to 45% of rated.' }),
  event('evt-03', 'wtg-t07', 'curtailment', `${D0}T03:30`, undefined, 3_960,
    'Şebeke kısıtı başladı', 'İletim operatörü talimatı: saha çıkışı 32 MW ile sınırlandı. T07 nominalin %45’ine çekildi.',
    { title: 'Grid curtailment started', detail: 'TSO instruction: site export capped at 32 MW. T07 set to 45% of rated.' }),
  event('evt-04', 'wtg-t12', 'maintenance', `${D0}T06:00`, undefined, 8_400,
    'Planlı bakım başladı', 'İE-2041: altı aylık periyodik bakım; yağ değişimi ve kanat kenar aşınma kontrolü.',
    { title: 'Scheduled maintenance started', detail: 'WO-2041: six-month service; oil change and blade edge wear inspection.' }, { workOrderId: 'wo-1' }),
  event('evt-05', 'wtg-t03', 'resume', `${D0}T01:20`, `${D0}T01:20`, 0,
    'Türbin devreye alındı', 'Pitch sensörü değişimi sonrası otomatik devreye alma doğrulandı.',
    { title: 'Turbine returned to service', detail: 'Automatic restart confirmed after pitch sensor replacement.' }),
  event('evt-06', 'wtg-t03', 'fault', `${D_1}T18:45`, `${D0}T01:20`, 14_300,
    'Pitch açısı sapma alarmı', 'Kanat 2 pitch açısı 4° sapma gösterdi; güvenlik durdurması. Sensör değiştirildi.',
    { title: 'Pitch angle deviation alarm', detail: 'Blade 2 pitch angle deviated 4°; safety stop. Sensor replaced.' },
    { closeNote: 'Sensör değişti, test turu temiz.' }),
  event('evt-07', 'wtg-t09', 'curtailment', `${D_1}T22:00`, `${D0}T06:00`, 5_040,
    'Gece gürültü modu', 'Yerleşim yakınlığı nedeniyle 22:00–06:00 arasında %70 güç sınırı.',
    { title: 'Night noise mode', detail: '70% power cap between 22:00 and 06:00 due to nearby settlement.' },
    { closeNote: 'Sabah 06:00’da otomatik kalktı.' }),
  event('evt-08', 'wtg-t01', 'maintenance', `${D_1}T09:00`, `${D_1}T15:30`, 12_600,
    'Yağ numunesi ve fren kontrolü', 'İE-2039 kapsamında dişli kutusu yağ numunesi alındı, mekanik fren balataları ölçüldü.',
    { title: 'Oil sample and brake check', detail: 'Gearbox oil sample taken and mechanical brake pads measured under WO-2039.' },
    { closeNote: 'Balata kalınlığı sınır içinde.' }),
  event('evt-09', 'wtg-t01', 'resume', `${D_1}T15:30`, `${D_1}T15:30`, 0,
    'Türbin devreye alındı', 'İE-2039 tamamlandı; üretime döndü.',
    { title: 'Turbine returned to service', detail: 'WO-2039 completed; back in production.' }),
  event('evt-10', 'wtg-t05', 'fault', `${D_1}T11:10`, `${D_1}T12:40`, 3_900,
    'Konverter aşırı akım kesintisi', 'Şebeke tarafı konverter aşırı akım koruması attı; uzaktan sıfırlama ile devreye alındı.',
    { title: 'Converter overcurrent trip', detail: 'Grid-side converter overcurrent protection tripped; remote reset and restart.' },
    { closeNote: 'Uzaktan sıfırlama yeterli oldu.' }),
  event('evt-11', 'wtg-t08', 'curtailment', `${D_2}T13:00`, `${D_2}T17:30`, 6_200,
    'Şebeke kısıtı', 'Öğleden sonra yük düşüşü; saha çıkışı 28 MW ile sınırlandı.',
    { title: 'Grid curtailment', detail: 'Afternoon load drop; site export capped at 28 MW.' },
    { closeNote: 'Kısıt talimatı 17:30’da kaldırıldı.' }),
  event('evt-12', 'wtg-t11', 'fault', `${D_2}T04:20`, `${D_2}T09:00`, 9_800,
    'Yaw motoru aşırı yük', 'Yaw motoru 3 termik koruması attı; motor değiştirildi.',
    { title: 'Yaw motor overload', detail: 'Yaw motor 3 thermal protection tripped; motor replaced.' },
    { closeNote: 'Yedek motor takıldı.' }),
  event('evt-13', 'wtg-t04', 'maintenance', `${D_3}T08:00`, `${D_3}T16:00`, 18_700,
    'Kanat kenar onarımı', 'İE-2038: üç kanatta hücum kenarı erozyon onarımı ve koruma bandı.',
    { title: 'Blade edge repair', detail: 'WO-2038: leading-edge erosion repair and protection tape on all three blades.' },
    { closeNote: 'Bant uygulaması tamam; 48 saat kürlenme.' })
]

const seedWorkOrders = (): WorkOrder[] => [
  { id: 'wo-1', code: 'İE-2041', turbineId: 'wtg-t12', status: 'inProgress', plannedDate: D0, team: 'Bakım ekibi A', startedAt: `${D0}T06:00`,
    task: 'Altı aylık periyodik bakım: yağ değişimi ve kanat kenar kontrolü', taskEn: 'Six-month service: oil change and blade edge inspection' },
  { id: 'wo-2', code: 'İE-2042', turbineId: 'wtg-t02', status: 'planned', plannedDate: D2, team: 'Bakım ekibi B',
    task: 'Yaw dişlisi gresleme ve fren diski ölçümü', taskEn: 'Yaw gear greasing and brake disc measurement' },
  { id: 'wo-3', code: 'İE-2043', turbineId: 'wtg-t08', status: 'planned', plannedDate: D4, team: 'Dış servis',
    task: 'Kule içi trafo termografi kontrolü', taskEn: 'In-tower transformer thermography check' },
  { id: 'wo-4', code: 'İE-2039', turbineId: 'wtg-t01', status: 'done', plannedDate: D_1, team: 'Bakım ekibi A', startedAt: `${D_1}T09:00`, completedAt: `${D_1}T15:30`, durationHours: 6,
    task: 'Dişli kutusu yağ numunesi ve mekanik fren kontrolü', taskEn: 'Gearbox oil sample and mechanical brake check', parts: 'Fren balatası ×2', note: 'Balata kalınlığı sınır içinde.' },
  { id: 'wo-5', code: 'İE-2038', turbineId: 'wtg-t04', status: 'done', plannedDate: D_3, team: 'Dış servis', startedAt: `${D_3}T08:00`, completedAt: `${D_3}T16:00`, durationHours: 8,
    task: 'Kanat hücum kenarı erozyon onarımı', taskEn: 'Blade leading-edge erosion repair', parts: 'Kenar koruma bandı ×6', note: '48 saat kürlenme sonrası devreye alındı.' }
]

const seedAudit = (): AuditEntry[] => [
  { id: 'au-01', at: `${D0}T06:05`, actor: 'planner', turbineId: 'wtg-t12', title: 'İş emri başlatıldı', detail: 'İE-2041 · T12 bakıma alındı.', en: { title: 'Work order started', detail: 'WO-2041 · T12 taken into maintenance.' } },
  { id: 'au-02', at: `${D0}T05:20`, actor: 'operator', turbineId: 'wtg-t10', title: 'Operatör notu eklendi', detail: 'T10 · yağ soğutucu fanı sesli çalışıyor.', en: { title: 'Operator note added', detail: 'T10 · oil cooler fan running loud.' } },
  { id: 'au-03', at: `${D0}T05:12`, actor: 'scada', turbineId: 'wtg-t10', title: 'Arıza olayı açıldı', detail: 'T10 · dişli kutusu sıcaklık alarmı, 86,4 °C.', en: { title: 'Fault event opened', detail: 'T10 · gearbox temperature alarm, 86.4 °C.' } },
  { id: 'au-04', at: `${D0}T03:32`, actor: 'operator', turbineId: 'wtg-t07', title: 'Kısıt uygulandı', detail: 'T07 · %45 · iletim operatörü talimatı.', en: { title: 'Curtailment applied', detail: 'T07 · 45% · TSO instruction.' } },
  { id: 'au-05', at: `${D0}T03:31`, actor: 'operator', turbineId: 'wtg-t06', title: 'Kısıt uygulandı', detail: 'T06 · %45 · iletim operatörü talimatı.', en: { title: 'Curtailment applied', detail: 'T06 · 45% · TSO instruction.' } },
  { id: 'au-06', at: `${D0}T01:20`, actor: 'supervisor', turbineId: 'wtg-t03', title: 'Arıza kapatıldı, türbin devreye alındı', detail: 'T03 · pitch sensörü değişti, test turu temiz.', en: { title: 'Fault closed, turbine commissioned', detail: 'T03 · pitch sensor replaced, test run clean.' } },
  { id: 'au-07', at: `${D_1}T16:40`, actor: 'planner', turbineId: 'wtg-t02', title: 'Bakım planlandı', detail: 'İE-2042 · T02 · Bakım ekibi B.', en: { title: 'Maintenance planned', detail: 'WO-2042 · T02 · Crew B.' } },
  { id: 'au-08', at: `${D_1}T15:30`, actor: 'planner', turbineId: 'wtg-t01', title: 'İş emri tamamlandı', detail: 'İE-2039 · 6 saat · fren balatası ×2.', en: { title: 'Work order completed', detail: 'WO-2039 · 6 h · brake pads ×2.' } },
  { id: 'au-09', at: `${D_1}T12:40`, actor: 'operator', turbineId: 'wtg-t05', title: 'Arıza kapatıldı, türbin devreye alındı', detail: 'T05 · konverter uzaktan sıfırlandı.', en: { title: 'Fault closed, turbine commissioned', detail: 'T05 · converter reset remotely.' } },
  { id: 'au-10', at: `${D_2}T14:05`, actor: 'planner', turbineId: 'wtg-t10', title: 'Telemetri eşiği güncellendi', detail: 'T10 · dişli kutusu 85 → 83 °C.', en: { title: 'Telemetry threshold updated', detail: 'T10 · gearbox 85 → 83 °C.' } }
]

export const createYelkovanSeed = (): YelkovanState => ({
  farmName: 'Çeşme Rüzgâr Santrali',
  gridLimit: 32_000,
  expectedCapacity: 0.78,
  turbines: seedTurbines(),
  events: seedEvents(),
  workOrders: seedWorkOrders(),
  audit: seedAudit(),
  // 24 saatlik üretim: gece düşük, öğleden sonra rüzgâr güçleniyor
  output: Array.from({ length: 24 }, (_, hour) => {
    const shape = Math.sin(((hour - 4) / 24) * Math.PI * 2) * 0.26 + 0.62
    const gust = Math.sin(hour / 2.4) * 0.07
    return Math.max(2_400, Math.round(31_000 * (shape + gust)))
  }),
  lastUpdated: `${D0}T06:05`
})
