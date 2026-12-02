import type { Bilingual, Locale } from './types'

export const copy = {
  TR: {
    brand: 'Kalkış', tagline: 'Dönüş Süreci Kontrolü', workspace: 'Demo çalışma alanı',
    nav: { turnaround: 'Dönüş süreci', stands: 'Apron', delays: 'Gecikme kaydı', audit: 'Denetim izi' },
    navLabel: 'Ürün menüsü', lang: 'Dil', reset: 'Demoyu sıfırla', resetDone: 'Demo verisi başlangıç durumuna getirildi.',
    undo: 'Geri al', undone: 'İşlem geri alındı.', cancel: 'Vazgeç', save: 'Kaydet', add: 'Ekle', edit: 'Düzenle', remove: 'Sil',
    min: 'dk', now: 'Şimdi', std: 'STD', etd: 'Tahmini kalkış', onBlocks: 'Park', clock: 'Simülasyon saati',
    onTime: 'Zamanında', atRisk: 'Riskli', delayed: 'Gecikmeli', departed: 'Kalktı', cancelled: 'İptal',
    done: 'Tamamlandı', active: 'Sürüyor', waiting: 'Bekliyor', late: 'Gecikmeli',
    supervisor: 'Apron amiri', coordinator: 'Yer hizmetleri koordinatörü',
    addFlight: 'Uçuş ekle', addTask: 'Görev ekle', addDelay: 'Gecikme ekle',

    tEyebrow: 'CANLI ÇİZELGE', tTitle: 'Uçak kalkışa yetişecek mi?',
    tLead: 'Paralel yürüyen yer hizmetleri tek zaman çizelgesinde; bir görev geciktiğinde onu bekleyen zincir ve kalkış tahmini anında kayar.',
    elapsed: 'Geçen süre', planned: 'Planlı yer süresi', remaining: 'Kalkışa kalan', riskyFlights: 'Apronda riskli uçuş', delayToday: 'Bugünkü gecikme',
    overrun: 'aşım', early: 'erken', records: 'kayıt', ofActive: 'aktif dönüş',
    timeline: 'Hizmet zaman çizelgesi', clickHint: 'Çubuğa tıklayın: o göreve nedeniyle gecikme ekleyin. Durum geçişleri satır sonunda.',
    chainNote: 'İniş bitmeden temizlik ve ikram başlamaz; temizlik, ikram ve yakıt bitmeden biniş başlamaz. Kargo bağımsız yürür ama kalkışı bekletir.',
    flight: 'Uçuş', aircraft: 'Tip', route: 'Rota', stand: 'Pozisyon', crew: 'Ekip', service: 'Hizmet',
    editFlight: 'Uçuşu düzenle', cancelFlight: 'Uçuşu iptal et', recordDeparture: 'Kalkışı kaydet',
    start: 'Başlat', complete: 'Tamamla', editTask: 'Görevi düzenle', deleteTask: 'Görevi sil', delayFor: 'Gecikme ekle',
    waitsFor: 'bekler', independent: 'bağımsız', plan: 'Plan', forecast: 'Tahmin',
    flightDelays: 'Bu uçuşun gecikmeleri', noFlightDelays: 'Bu uçuşta kayıtlı gecikme yok', noFlightDelaysHint: 'Bir çubuğa tıklayarak ya da “Gecikme ekle” ile kayıt açın.',
    recent: 'Son işlemler', noRecent: 'Bu uçuşta henüz işlem yok',
    noFlight: 'Apronda aktif dönüş yok', noFlightHint: 'Yeni bir uçuş ekleyin; uçak tipine göre hizmet planı otomatik kurulur.',
    departedNote: 'Bu uçuş kalktı; çizelge kayıt amaçlı donduruldu.',
    allDone: 'Tüm görevler tamamlandı — kalkış kaydedilebilir.',

    sEyebrow: 'APRON GÖRÜNÜMÜ', sTitle: 'Apronda şu an ne var?', sLead: 'Her park pozisyonunun uçuşu, geçen ve planlı süresi, risk durumu ve tahmini kalkışı; boş pozisyona doğrudan uçuş atanır.',
    sortBy: 'Sırala', byDeparture: 'Kalkışa göre', byRisk: 'Riske göre',
    open: 'Pozisyonu aç', assign: 'Uçuş ata', emptyStand: 'Boş pozisyon', emptyStandHint: 'Atanmış uçuş yok',
    nextTask: 'Sıradaki', runningTasks: 'Süren görev', activeFlights: 'Aktif dönüş', freeStands: 'Boş pozisyon',
    board: 'Kalkış sırası', boardLead: 'Tahmini kalkışa göre sıralı; fark STD’ye göre.',
    progress: 'İlerleme', delta: 'Fark', status: 'Durum', departedToday: 'Bugün kalkan',

    dEyebrow: 'GECİKME KAYDI', dTitle: 'Gecikme nereden geldi?', dLead: 'Tüm uçuşların gecikmeleri neden koduyla kayıtlı; her kaydın kalkışa yansıyan payı zincirden yeniden hesaplanır.',
    search: 'Uçuş, hizmet veya not ara', reason: 'Neden', allReasons: 'Tüm nedenler', allFlights: 'Tüm uçuşlar', allServices: 'Tüm hizmetler',
    time: 'Saat', minutes: 'Dakika', impact: 'Kalkışa etki', note: 'Not', by: 'Kaydeden', actions: 'İşlem', absorbedShort: 'emildi',
    totalLogged: 'Kayıtlı gecikme', toDeparture: 'Kalkışa yansıyan', absorbed: 'Zincirde emilen', byReason: 'Nedene göre dağılım',
    noDelays: 'Kayıt bulunamadı', noDelaysHint: 'Filtreleri temizleyin ya da yeni bir gecikme kaydı açın.', noDelaysAtAll: 'Henüz gecikme kaydı yok',
    clearFilters: 'Filtreleri temizle', openTimeline: 'Çizelgede aç', shown: 'gösterilen',

    aEyebrow: 'DENETİM İZİ', aTitle: 'Kim, ne zaman, ne yaptı?', aLead: 'Her uçuş, görev ve gecikme işlemi rol ve saat damgasıyla kayıt altında.',
    aSearch: 'İşlem veya uçuş ara', noAudit: 'Kayıt yok', noAuditHint: 'Bir işlem yaptığınızda burada görünür.', allActors: 'Tüm roller',

    fAdd: 'Uçuş ekle', fEdit: 'Uçuşu düzenle', flightNo: 'Uçuş numarası', aircraftType: 'Uçak tipi', standField: 'Park pozisyonu',
    onBlocksField: 'Park saati', stdField: 'Planlı kalkış (STD)', groundField: 'Planlı yer süresi', crewField: 'Sorumlu ekip',
    templateHint: '{type} şablonu: 6 hizmet, {n} dk planlı yer süresi.', groundHint: 'Yer süresi: {n} dk',
    errFlightNo: 'Uçuş numarası gerekli (örn. DM1 2340).', errRoute: 'Rota gerekli (örn. IST → ADB → IST).', errStand: 'Bu pozisyon dolu; başka bir pozisyon seçin.', errStd: 'STD park saatinden en az 15 dk sonra olmalı.',
    occupied: 'dolu',

    kAdd: 'Görev ekle', kEdit: 'Görevi düzenle', kind: 'Hizmet türü', taskName: 'Görev adı', duration: 'Süre', dependsOn: 'Hangi görevleri bekler',
    offset: 'Başlangıç (park anından)', noDeps: 'Bağımsız başlar', errName: 'Görev adı gerekli.', cycle: 'döngü oluşturur',

    gAdd: 'Gecikme ekle', gEdit: 'Gecikmeyi düzenle', taskField: 'Hizmet', minutesField: 'Dakika', reasonField: 'Neden kodu', noteField: 'Not',
    notePlaceholder: 'Ne oldu? Kısa ve somut.', forecastHint: 'Kalkış tahmini {a} → {b}', errMinutes: 'En az 1 dakika girin.',

    msgFlightAdded: 'Uçuş eklendi: {no} · STD {t}.', msgFlightUpdated: 'Uçuş güncellendi: {no}.', msgFlightCancelled: 'Uçuş iptal edildi: {no}.',
    msgDeparture: 'Kalkış kaydedildi: {no} · {d}.', msgTaskAdded: 'Görev eklendi: {name} · tahmini kalkış {t}.', msgTaskUpdated: 'Görev güncellendi: {name} · tahmini kalkış {t}.',
    msgTaskDeleted: 'Görev silindi: {name}.', msgTaskStarted: '{name} başladı.', msgTaskDone: '{name} tamamlandı · tahmini kalkış {t}.',
    msgDelayAdded: 'Gecikme kaydedildi: +{m} dk ({r}) · tahmini kalkış {t}.', msgDelayUpdated: 'Gecikme güncellendi · tahmini kalkış {t}.', msgDelayDeleted: 'Gecikme silindi · tahmini kalkış {t}.',

    auFlightAdded: 'Uçuş eklendi', auFlightUpdated: 'Uçuş güncellendi', auFlightCancelled: 'Uçuş iptal edildi', auDeparture: 'Kalkış kaydedildi',
    auTaskAdded: 'Görev eklendi', auTaskUpdated: 'Görev güncellendi', auTaskDeleted: 'Görev silindi', auTaskStarted: 'Görev başlatıldı', auTaskDone: 'Görev tamamlandı',
    auDelayAdded: 'Gecikme eklendi', auDelayUpdated: 'Gecikme güncellendi', auDelayDeleted: 'Gecikme silindi',
    select: 'Seçin'
  },
  EN: {
    brand: 'Kalkış', tagline: 'Turnaround Control', workspace: 'Demo workspace',
    nav: { turnaround: 'Turnaround', stands: 'Apron', delays: 'Delay log', audit: 'Audit trail' },
    navLabel: 'Product navigation', lang: 'Language', reset: 'Reset demo', resetDone: 'Demo data restored to its starting state.',
    undo: 'Undo', undone: 'Action reverted.', cancel: 'Cancel', save: 'Save', add: 'Add', edit: 'Edit', remove: 'Delete',
    min: 'min', now: 'Now', std: 'STD', etd: 'Forecast departure', onBlocks: 'On blocks', clock: 'Simulation clock',
    onTime: 'On time', atRisk: 'At risk', delayed: 'Delayed', departed: 'Departed', cancelled: 'Cancelled',
    done: 'Complete', active: 'In progress', waiting: 'Waiting', late: 'Late',
    supervisor: 'Apron supervisor', coordinator: 'Ground handling coordinator',
    addFlight: 'Add flight', addTask: 'Add task', addDelay: 'Add delay',

    tEyebrow: 'LIVE TIMELINE', tTitle: 'Will the aircraft make its slot?',
    tLead: 'Parallel ground services on one timeline; when a task slips, the chain waiting on it and the departure forecast shift instantly.',
    elapsed: 'Elapsed', planned: 'Scheduled ground time', remaining: 'To departure', riskyFlights: 'Flights at risk on apron', delayToday: 'Delay today',
    overrun: 'overrun', early: 'early', records: 'records', ofActive: 'active turnarounds',
    timeline: 'Service timeline', clickHint: 'Click a bar to log a delay with a reason code. Status transitions sit at the row end.',
    chainNote: 'Cleaning and catering wait for deboarding; boarding waits for cleaning, catering and fuel. Cargo runs independently but holds the departure.',
    flight: 'Flight', aircraft: 'Type', route: 'Route', stand: 'Stand', crew: 'Crew', service: 'Service',
    editFlight: 'Edit flight', cancelFlight: 'Cancel flight', recordDeparture: 'Record departure',
    start: 'Start', complete: 'Complete', editTask: 'Edit task', deleteTask: 'Delete task', delayFor: 'Add delay',
    waitsFor: 'after', independent: 'independent', plan: 'Plan', forecast: 'Forecast',
    flightDelays: 'Delays on this flight', noFlightDelays: 'No delays logged on this flight', noFlightDelaysHint: 'Click a bar or use “Add delay” to open a record.',
    recent: 'Recent actions', noRecent: 'No actions on this flight yet',
    noFlight: 'No active turnaround on the apron', noFlightHint: 'Add a flight; the service plan is built from the aircraft type.',
    departedNote: 'This flight has departed; the timeline is frozen for the record.',
    allDone: 'All tasks complete — departure can be recorded.',

    sEyebrow: 'APRON OVERVIEW', sTitle: 'What is on the apron now?', sLead: 'Flight, elapsed and scheduled time, risk and forecast departure per stand; assign a flight straight to an empty stand.',
    sortBy: 'Sort', byDeparture: 'By departure', byRisk: 'By risk',
    open: 'Open stand', assign: 'Assign flight', emptyStand: 'Empty stand', emptyStandHint: 'No flight assigned',
    nextTask: 'Next', runningTasks: 'Running tasks', activeFlights: 'Active turnarounds', freeStands: 'Free stands',
    board: 'Departure sequence', boardLead: 'Ordered by forecast departure; delta is against STD.',
    progress: 'Progress', delta: 'Delta', status: 'Status', departedToday: 'Departed today',

    dEyebrow: 'DELAY LOG', dTitle: 'Where did the delay come from?', dLead: 'Delays across all flights with a reason code; each record’s share that reaches departure is recomputed from the chain.',
    search: 'Search flight, service or note', reason: 'Reason', allReasons: 'All reasons', allFlights: 'All flights', allServices: 'All services',
    time: 'Time', minutes: 'Minutes', impact: 'Departure impact', note: 'Note', by: 'Logged by', actions: 'Actions', absorbedShort: 'absorbed',
    totalLogged: 'Logged delay', toDeparture: 'Reaching departure', absorbed: 'Absorbed by chain', byReason: 'By reason code',
    noDelays: 'No records found', noDelaysHint: 'Clear the filters or open a new delay record.', noDelaysAtAll: 'No delay records yet',
    clearFilters: 'Clear filters', openTimeline: 'Open in timeline', shown: 'shown',

    aEyebrow: 'AUDIT TRAIL', aTitle: 'Who did what, and when?', aLead: 'Every flight, task and delay action is recorded with role and timestamp.',
    aSearch: 'Search action or flight', noAudit: 'No records', noAuditHint: 'Actions you take will appear here.', allActors: 'All roles',

    fAdd: 'Add flight', fEdit: 'Edit flight', flightNo: 'Flight number', aircraftType: 'Aircraft type', standField: 'Stand',
    onBlocksField: 'On-blocks time', stdField: 'Scheduled departure (STD)', groundField: 'Scheduled ground time', crewField: 'Responsible crew',
    templateHint: '{type} template: 6 services, {n} min scheduled ground time.', groundHint: 'Ground time: {n} min',
    errFlightNo: 'Flight number is required (e.g. DM1 2340).', errRoute: 'Route is required (e.g. IST → ADB → IST).', errStand: 'That stand is occupied; choose another.', errStd: 'STD must be at least 15 min after on-blocks.',
    occupied: 'occupied',

    kAdd: 'Add task', kEdit: 'Edit task', kind: 'Service type', taskName: 'Task name', duration: 'Duration', dependsOn: 'Waits for',
    offset: 'Start (from on-blocks)', noDeps: 'Starts independently', errName: 'Task name is required.', cycle: 'would create a cycle',

    gAdd: 'Add delay', gEdit: 'Edit delay', taskField: 'Service', minutesField: 'Minutes', reasonField: 'Reason code', noteField: 'Note',
    notePlaceholder: 'What happened? Short and concrete.', forecastHint: 'Departure forecast {a} → {b}', errMinutes: 'Enter at least 1 minute.',

    msgFlightAdded: 'Flight added: {no} · STD {t}.', msgFlightUpdated: 'Flight updated: {no}.', msgFlightCancelled: 'Flight cancelled: {no}.',
    msgDeparture: 'Departure recorded: {no} · {d}.', msgTaskAdded: 'Task added: {name} · forecast departure {t}.', msgTaskUpdated: 'Task updated: {name} · forecast departure {t}.',
    msgTaskDeleted: 'Task deleted: {name}.', msgTaskStarted: '{name} started.', msgTaskDone: '{name} complete · forecast departure {t}.',
    msgDelayAdded: 'Delay logged: +{m} min ({r}) · forecast departure {t}.', msgDelayUpdated: 'Delay updated · forecast departure {t}.', msgDelayDeleted: 'Delay deleted · forecast departure {t}.',

    auFlightAdded: 'Flight added', auFlightUpdated: 'Flight updated', auFlightCancelled: 'Flight cancelled', auDeparture: 'Departure recorded',
    auTaskAdded: 'Task added', auTaskUpdated: 'Task updated', auTaskDeleted: 'Task deleted', auTaskStarted: 'Task started', auTaskDone: 'Task completed',
    auDelayAdded: 'Delay added', auDelayUpdated: 'Delay updated', auDelayDeleted: 'Delay deleted',
    select: 'Select'
  }
} as const

export type Copy = (typeof copy)[Locale]
export type CopyKey = { [K in keyof Copy]: Copy[K] extends string ? K : never }[keyof Copy]

/** '{name}' yer tutucularını doldurur */
export function fmt(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''))
}

/** Aynı anahtarın iki dilli karşılığı — denetim izi kayıtları için */
export function bi(key: CopyKey, vars: Record<string, string | number> = {}): Bilingual {
  return { TR: fmt(copy.TR[key], vars), EN: fmt(copy.EN[key], vars) }
}

/** İki dilde ayrı değişkenlerle */
export function bi2(key: CopyKey, trVars: Record<string, string | number>, enVars: Record<string, string | number>): Bilingual {
  return { TR: fmt(copy.TR[key], trVars), EN: fmt(copy.EN[key], enVars) }
}
