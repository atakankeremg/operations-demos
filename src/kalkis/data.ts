import type {
  AircraftType, AuditEntry, Bilingual, Crew, DelayReason, DelayRecord, Flight, KalkisState, ServiceKind, ServiceTask
} from './types'

/** Senaryo günü ve "şimdi" saati; tohum bugüne kaydırılır, saat korunur */
export const SCENARIO_DATE = '2026-10-14'
export const SCENARIO_NOW_TIME = '10:24'

export const AIRCRAFT_TYPES: AircraftType[] = ['A320', 'A321', 'B738', 'E190']

export const aircraftNames: Record<AircraftType, string> = {
  A320: 'Airbus A320', A321: 'Airbus A321', B738: 'Boeing 737-800', E190: 'Embraer E190'
}

export const serviceLabels: Record<ServiceKind, Bilingual> = {
  deboard: { TR: 'Yolcu indirme', EN: 'Passenger deboarding' },
  clean: { TR: 'Kabin temizliği', EN: 'Cabin cleaning' },
  catering: { TR: 'İkram yüklemesi', EN: 'Catering uplift' },
  fuel: { TR: 'Yakıt ikmali', EN: 'Refuelling' },
  cargo: { TR: 'Bagaj ve kargo', EN: 'Baggage and cargo' },
  board: { TR: 'Yolcu bindirme', EN: 'Passenger boarding' },
  deice: { TR: 'Buzlanma önleme', EN: 'De-icing' },
  water: { TR: 'Su ikmali', EN: 'Potable water' },
  lavatory: { TR: 'Tuvalet servisi', EN: 'Lavatory service' },
  custom: { TR: 'Özel görev', EN: 'Custom task' }
}

export const serviceOrder: ServiceKind[] = ['deboard', 'clean', 'catering', 'fuel', 'cargo', 'board', 'deice', 'water', 'lavatory', 'custom']

export const reasonLabels: Record<DelayReason, Bilingual> = {
  crew: { TR: 'Ekip', EN: 'Crew' },
  equipment: { TR: 'Ekipman', EN: 'Equipment' },
  weather: { TR: 'Hava', EN: 'Weather' },
  passenger: { TR: 'Yolcu', EN: 'Passenger' },
  baggage: { TR: 'Bagaj', EN: 'Baggage' },
  atc: { TR: 'Kule', EN: 'ATC' }
}

export const reasonOrder: DelayReason[] = ['crew', 'equipment', 'weather', 'passenger', 'baggage', 'atc']

export const CREWS: Crew[] = [
  { id: 'cr-gh-a', name: { TR: 'Yer Hizmetleri A', EN: 'Ground Handling A' } },
  { id: 'cr-gh-b', name: { TR: 'Yer Hizmetleri B', EN: 'Ground Handling B' } },
  { id: 'cr-cl-2', name: { TR: 'Temizlik Ekibi 2', EN: 'Cleaning Crew 2' } },
  { id: 'cr-cl-3', name: { TR: 'Temizlik Ekibi 3', EN: 'Cleaning Crew 3' } },
  { id: 'cr-cat', name: { TR: 'İkram Servisi', EN: 'Catering Service' } },
  { id: 'cr-fu-1', name: { TR: 'Yakıt Ekibi 1', EN: 'Fuel Crew 1' } },
  { id: 'cr-fu-2', name: { TR: 'Yakıt Ekibi 2', EN: 'Fuel Crew 2' } },
  { id: 'cr-rp-a', name: { TR: 'Ramp Ekibi A', EN: 'Ramp Crew A' } },
  { id: 'cr-rp-b', name: { TR: 'Ramp Ekibi B', EN: 'Ramp Crew B' } },
  { id: 'cr-ice', name: { TR: 'Buz Önleme Ekibi', EN: 'De-icing Crew' } }
]

/** Hizmet türünün varsayılan ekibi */
export const defaultCrew: Record<ServiceKind, string> = {
  deboard: 'cr-gh-a', clean: 'cr-cl-3', catering: 'cr-cat', fuel: 'cr-fu-1', cargo: 'cr-rp-b', board: 'cr-gh-a',
  deice: 'cr-ice', water: 'cr-rp-a', lavatory: 'cr-rp-a', custom: 'cr-gh-b'
}

/** Sonradan eklenebilen görevlerin varsayılan süresi */
export const defaultDuration: Record<ServiceKind, number> = {
  deboard: 10, clean: 13, catering: 12, fuel: 17, cargo: 20, board: 16, deice: 12, water: 8, lavatory: 8, custom: 10
}

interface TemplateTask { kind: ServiceKind; offset: number; duration: number; after: ServiceKind[] }

/* Uçak tipine göre hazır hizmet planı. Zincir: iniş bitmeden temizlik ve ikram
   başlamaz; temizlik, ikram ve yakıt bitmeden biniş başlamaz. Kargo bağımsız
   yürür ama kalkışı bekletir. */
export const templates: Record<AircraftType, { ground: number; tasks: TemplateTask[] }> = {
  A320: {
    ground: 45,
    tasks: [
      { kind: 'deboard', offset: 1, duration: 10, after: [] },
      { kind: 'clean', offset: 0, duration: 13, after: ['deboard'] },
      { kind: 'catering', offset: 0, duration: 12, after: ['deboard'] },
      { kind: 'fuel', offset: 5, duration: 17, after: [] },
      { kind: 'cargo', offset: 2, duration: 20, after: [] },
      { kind: 'board', offset: 0, duration: 16, after: ['clean', 'catering', 'fuel'] }
    ]
  },
  A321: {
    ground: 50,
    tasks: [
      { kind: 'deboard', offset: 1, duration: 12, after: [] },
      { kind: 'clean', offset: 0, duration: 15, after: ['deboard'] },
      { kind: 'catering', offset: 0, duration: 14, after: ['deboard'] },
      { kind: 'fuel', offset: 5, duration: 20, after: [] },
      { kind: 'cargo', offset: 2, duration: 24, after: [] },
      { kind: 'board', offset: 0, duration: 19, after: ['clean', 'catering', 'fuel'] }
    ]
  },
  B738: {
    ground: 45,
    tasks: [
      { kind: 'deboard', offset: 1, duration: 10, after: [] },
      { kind: 'clean', offset: 0, duration: 13, after: ['deboard'] },
      { kind: 'catering', offset: 0, duration: 11, after: ['deboard'] },
      { kind: 'fuel', offset: 5, duration: 16, after: [] },
      { kind: 'cargo', offset: 2, duration: 20, after: [] },
      { kind: 'board', offset: 0, duration: 16, after: ['clean', 'catering', 'fuel'] }
    ]
  },
  E190: {
    ground: 35,
    tasks: [
      { kind: 'deboard', offset: 1, duration: 7, after: [] },
      { kind: 'clean', offset: 0, duration: 9, after: ['deboard'] },
      { kind: 'catering', offset: 0, duration: 8, after: ['deboard'] },
      { kind: 'fuel', offset: 4, duration: 12, after: [] },
      { kind: 'cargo', offset: 2, duration: 13, after: [] },
      { kind: 'board', offset: 0, duration: 11, after: ['clean', 'catering', 'fuel'] }
    ]
  }
}

/** Şablondan görev listesi üretir; kimlikler uçuşa bağlıdır */
export function tasksFromTemplate(flightId: string, type: AircraftType): ServiceTask[] {
  const idOf = (kind: ServiceKind) => `${flightId}-${kind}`
  return templates[type].tasks.map(item => ({
    id: idOf(item.kind),
    kind: item.kind,
    label: serviceLabels[item.kind],
    dependsOn: item.after.map(idOf),
    offset: item.offset,
    duration: item.duration,
    crewId: defaultCrew[item.kind],
    status: 'planned'
  }))
}

/* ------------------------------------------------------------------ tohum */

const at = (time: string) => `${SCENARIO_DATE}T${time}`

interface SeedFlight {
  id: string; flightNo: string; aircraft: AircraftType; route: string; standId: string
  onBlocks: string; ground: number; crewId: string; departedAt?: number
  /** Ekip değişiklikleri: görev türü → ekip */
  crews?: Partial<Record<ServiceKind, string>>
}

const seedFlight = (item: SeedFlight): Flight => {
  const tasks = tasksFromTemplate(item.id, item.aircraft)
  for (const task of tasks) {
    const crew = item.crews?.[task.kind]
    if (crew) task.crewId = crew
  }
  return {
    id: item.id, flightNo: item.flightNo, aircraft: item.aircraft, route: item.route, standId: item.standId,
    onBlocks: at(item.onBlocks), plannedGround: item.ground, crewId: item.crewId,
    status: item.departedAt ? 'departed' : 'turnaround', offBlocksMinute: item.departedAt, tasks
  }
}

const delay = (
  id: string, flightId: string, kind: ServiceKind, minutes: number, reason: DelayReason, time: string, by: DelayRecord['by'], note: Bilingual
): DelayRecord => ({ id, flightId, taskId: `${flightId}-${kind}`, minutes, reason, note, recordedAt: at(time), by })

const audit = (id: string, time: string, actor: AuditEntry['actor'], title: Bilingual, detail: Bilingual, flightId?: string): AuditEntry =>
  ({ id, at: at(time), actor, title, detail, flightId })

export const createKalkisSeed = (): KalkisState => ({
  airport: { TR: 'İzmir Adnan Menderes · Dış Hatlar', EN: 'İzmir Adnan Menderes · International' },
  day: SCENARIO_DATE,
  clockOffset: 0,
  stands: [
    { id: 'st-a12', code: 'A12', apron: 'A' },
    { id: 'st-a14', code: 'A14', apron: 'A' },
    { id: 'st-b03', code: 'B03', apron: 'B' },
    { id: 'st-b07', code: 'B07', apron: 'B' },
    { id: 'st-b09', code: 'B09', apron: 'B' },
    { id: 'st-c02', code: 'C02', apron: 'C' }
  ],
  crews: CREWS,
  activeFlightId: 'fl-2318',
  flights: [
    /* Şu an apronda */
    seedFlight({ id: 'fl-2318', flightNo: 'DM1 2318', aircraft: 'A321', route: 'IST → ADB → IST', standId: 'st-a12', onBlocks: '10:10', ground: 50, crewId: 'cr-gh-a' }),
    seedFlight({ id: 'fl-1142', flightNo: 'DM2 1142', aircraft: 'B738', route: 'SAW → ADB → SAW', standId: 'st-a14', onBlocks: '10:12', ground: 45, crewId: 'cr-gh-b', crews: { clean: 'cr-cl-2', fuel: 'cr-fu-2', cargo: 'cr-rp-a' } }),
    seedFlight({ id: 'fl-0877', flightNo: 'DM3 877', aircraft: 'B738', route: 'AYT → ADB → AYT', standId: 'st-b03', onBlocks: '09:46', ground: 40, crewId: 'cr-gh-b', crews: { deboard: 'cr-gh-b', board: 'cr-gh-b', clean: 'cr-cl-2' } }),
    seedFlight({ id: 'fl-2332', flightNo: 'DM1 2332', aircraft: 'A320', route: 'ESB → ADB → ESB', standId: 'st-b07', onBlocks: '10:20', ground: 45, crewId: 'cr-gh-a', crews: { fuel: 'cr-fu-2', cargo: 'cr-rp-a' } }),
    seedFlight({ id: 'fl-7042', flightNo: 'DM4 7042', aircraft: 'E190', route: 'ADB → ESB', standId: 'st-b09', onBlocks: '10:02', ground: 35, crewId: 'cr-gh-b', crews: { deboard: 'cr-gh-b', board: 'cr-gh-b', cargo: 'cr-rp-a' } }),
    /* Sabah kalkanlar — gecikme kaydı bunlardan dolu */
    seedFlight({ id: 'fl-2306', flightNo: 'DM1 2306', aircraft: 'A320', route: 'IST → ADB → IST', standId: 'st-a12', onBlocks: '07:35', ground: 45, crewId: 'cr-gh-a', departedAt: 56 }),
    seedFlight({ id: 'fl-1128', flightNo: 'DM2 1128', aircraft: 'B738', route: 'SAW → ADB → SAW', standId: 'st-a14', onBlocks: '08:05', ground: 45, crewId: 'cr-gh-b', departedAt: 53 }),
    seedFlight({ id: 'fl-0861', flightNo: 'DM3 861', aircraft: 'B738', route: 'ADB → AYT', standId: 'st-b03', onBlocks: '08:40', ground: 40, crewId: 'cr-gh-b', departedAt: 53 }),
    seedFlight({ id: 'fl-7036', flightNo: 'DM4 7036', aircraft: 'E190', route: 'ESB → ADB → ESB', standId: 'st-b09', onBlocks: '09:05', ground: 35, crewId: 'cr-gh-b', departedAt: 41 })
  ],
  delays: [
    delay('dl-01', 'fl-2306', 'deboard', 3, 'passenger', '07:49', 'coordinator', { TR: 'Refakatli yolcu için ambulift beklendi.', EN: 'Waited for ambulift for an assisted passenger.' }),
    delay('dl-02', 'fl-2306', 'clean', 6, 'crew', '08:04', 'coordinator', { TR: 'Temizlik ekibi önceki uçaktan geç ayrıldı.', EN: 'Cleaning crew released late from the previous aircraft.' }),
    delay('dl-03', 'fl-2306', 'board', 4, 'passenger', '08:22', 'supervisor', { TR: 'Son çağrıya 6 yolcu geç geldi.', EN: 'Six passengers arrived late at final call.' }),
    delay('dl-04', 'fl-1128', 'cargo', 8, 'baggage', '08:21', 'coordinator', { TR: 'Transfer bagajı aktarma bandından geç geldi.', EN: 'Transfer bags arrived late from the sortation belt.' }),
    delay('dl-05', 'fl-1128', 'fuel', 5, 'equipment', '08:17', 'coordinator', { TR: 'Yakıt hidrant aracı pompa arızası, yedek araç çağrıldı.', EN: 'Hydrant dispenser pump fault, backup vehicle called.' }),
    delay('dl-06', 'fl-0861', 'fuel', 7, 'weather', '08:52', 'supervisor', { TR: 'Yıldırım uyarısı: apronda yakıt ikmali durduruldu.', EN: 'Lightning alert: refuelling suspended on the apron.' }),
    delay('dl-07', 'fl-0861', 'catering', 3, 'crew', '08:58', 'coordinator', { TR: 'İkram aracı sürücü değişimi için bekledi.', EN: 'Catering truck waited for a driver change.' }),
    delay('dl-08', 'fl-0861', 'cargo', 4, 'equipment', '09:03', 'coordinator', { TR: 'Bagaj bant aracı arızası, ikinci araç getirildi.', EN: 'Belt loader fault, second loader brought in.' }),
    delay('dl-09', 'fl-7036', 'deboard', 2, 'passenger', '09:14', 'coordinator', { TR: 'Kabin bagajı tartışması inişi yavaşlattı.', EN: 'Cabin bag dispute slowed deboarding.' }),
    delay('dl-10', 'fl-7036', 'board', 4, 'atc', '09:33', 'supervisor', { TR: 'Kule kalkış slotunu 4 dk ileri aldı; biniş yavaşlatıldı.', EN: 'Tower moved the departure slot 4 min; boarding paced down.' }),
    delay('dl-11', 'fl-0877', 'cargo', 9, 'baggage', '10:01', 'coordinator', { TR: 'Gelen bagajda etiket uyuşmazlığı, 3 bagaj yeniden sayıldı.', EN: 'Tag mismatch on inbound bags, three bags recounted.' }),
    delay('dl-12', 'fl-0877', 'board', 6, 'passenger', '10:19', 'supervisor', { TR: 'Kapıda eksik yolcu araması, bagajı indirmeye hazırlandı.', EN: 'Missing passenger paged at the gate, bag offload prepared.' }),
    delay('dl-13', 'fl-7042', 'fuel', 5, 'equipment', '10:13', 'coordinator', { TR: 'Yakıt sayacı kalibrasyon hatası, araç değiştirildi.', EN: 'Fuel meter calibration fault, vehicle swapped.' }),
    delay('dl-14', 'fl-2318', 'catering', 4, 'equipment', '10:22', 'coordinator', { TR: 'İkram yükleyici platformu yavaş kalktı.', EN: 'Catering hi-loader platform raised slowly.' }),
    delay('dl-15', 'fl-2318', 'cargo', 3, 'baggage', '10:18', 'coordinator', { TR: 'Son konteyner geç geldi.', EN: 'Last ULD arrived late.' }),
    delay('dl-16', 'fl-1142', 'deboard', 2, 'passenger', '10:21', 'coordinator', { TR: 'Tekerlekli sandalye yolcusu için köprü beklendi.', EN: 'Waited on the bridge for a wheelchair passenger.' })
  ],
  audit: [
    audit('au-01', '07:34', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM1 2306 · A320 · A12 · STD 08:20', EN: 'DM1 2306 · A320 · A12 · STD 08:20' }, 'fl-2306'),
    audit('au-02', '08:31', 'supervisor', { TR: 'Kalkış kaydedildi', EN: 'Departure recorded' }, { TR: 'DM1 2306 · +11 dk', EN: 'DM1 2306 · +11 min' }, 'fl-2306'),
    audit('au-03', '08:58', 'supervisor', { TR: 'Kalkış kaydedildi', EN: 'Departure recorded' }, { TR: 'DM2 1128 · +8 dk', EN: 'DM2 1128 · +8 min' }, 'fl-1128'),
    audit('au-04', '09:33', 'supervisor', { TR: 'Kalkış kaydedildi', EN: 'Departure recorded' }, { TR: 'DM3 861 · +13 dk', EN: 'DM3 861 · +13 min' }, 'fl-0861'),
    audit('au-05', '09:45', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM3 877 · B738 · B03 · STD 10:26', EN: 'DM3 877 · B738 · B03 · STD 10:26' }, 'fl-0877'),
    audit('au-06', '09:46', 'supervisor', { TR: 'Kalkış kaydedildi', EN: 'Departure recorded' }, { TR: 'DM4 7036 · +6 dk', EN: 'DM4 7036 · +6 min' }, 'fl-7036'),
    audit('au-07', '10:01', 'coordinator', { TR: 'Gecikme eklendi', EN: 'Delay added' }, { TR: 'DM3 877 · Bagaj ve kargo · +9 dk · Bagaj', EN: 'DM3 877 · Baggage and cargo · +9 min · Baggage' }, 'fl-0877'),
    audit('au-08', '10:02', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM4 7042 · E190 · B09 · STD 10:37', EN: 'DM4 7042 · E190 · B09 · STD 10:37' }, 'fl-7042'),
    audit('au-09', '10:09', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM1 2318 · A321 · A12 · STD 11:00', EN: 'DM1 2318 · A321 · A12 · STD 11:00' }, 'fl-2318'),
    audit('au-10', '10:11', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM2 1142 · B738 · A14 · STD 10:57', EN: 'DM2 1142 · B738 · A14 · STD 10:57' }, 'fl-1142'),
    audit('au-11', '10:13', 'coordinator', { TR: 'Gecikme eklendi', EN: 'Delay added' }, { TR: 'DM4 7042 · Yakıt ikmali · +5 dk · Ekipman', EN: 'DM4 7042 · Refuelling · +5 min · Equipment' }, 'fl-7042'),
    audit('au-12', '10:15', 'coordinator', { TR: 'Görev ekibi değişti', EN: 'Task crew changed' }, { TR: 'DM2 1142 · Kabin temizliği · Temizlik Ekibi 2', EN: 'DM2 1142 · Cabin cleaning · Cleaning Crew 2' }, 'fl-1142'),
    audit('au-13', '10:19', 'supervisor', { TR: 'Gecikme eklendi', EN: 'Delay added' }, { TR: 'DM3 877 · Yolcu bindirme · +6 dk · Yolcu', EN: 'DM3 877 · Passenger boarding · +6 min · Passenger' }, 'fl-0877'),
    audit('au-14', '10:19', 'supervisor', { TR: 'Uçuş eklendi', EN: 'Flight added' }, { TR: 'DM1 2332 · A320 · B07 · STD 11:05', EN: 'DM1 2332 · A320 · B07 · STD 11:05' }, 'fl-2332'),
    audit('au-15', '10:22', 'coordinator', { TR: 'Gecikme eklendi', EN: 'Delay added' }, { TR: 'DM1 2318 · İkram yüklemesi · +4 dk · Ekipman', EN: 'DM1 2318 · Catering uplift · +4 min · Equipment' }, 'fl-2318')
  ].reverse(),
  lastUpdated: at('10:22')
})
