/** Arayüz metinleri — her anahtar iki dilde; karışık metin olmaz */

const TR = {
  brand: 'Debi', tagline: 'Su Kaybı Kontrolü', reset: 'Demoyu sıfırla', lang: 'Dil', nav: 'Ürün menüsü',
  network: 'Şebeke', zones: 'Bölgeler', leaks: 'Kayıp kayıtları', repairs: 'Onarımlar',
  addLeak: 'Kayıp kaydı ekle', addReading: 'Ölçüm gir', assignCrew: 'Ekip ata',

  /* şebeke */
  netTitle: 'Şebekeye verilen su nereye gidiyor?',
  netLead: 'Depodan mahalleye uzanan hatlarda debi, basınç ve kayıp aynı görünümde; vana kapanınca etkilenen bölge, kayıt kapanınca KPI anında değişir.',
  supplied: 'Verilen su', billed: 'Faturalanan', loss: 'Kayıp-kaçak', lossRate: 'Kayıp oranı',
  openLeaks: 'Açık kayıt', isolatedPipes: 'İzole hat',
  perDay: 'm³/gün', perHour: 'm³/sa', bar: 'bar',
  stageEyebrow: 'CANLI ŞEMA', layout: 'Şebeke şeması',
  legendNormal: 'Normal akış', legendLeak: 'Aktif kayıp', legendClosed: 'Vana kapalı',
  pipeAria: 'Hattı incele', inspectorEyebrow: 'SEÇİLİ HAT',
  flow: 'Debi', diameter: 'Çap', laid: 'Döşeme', pressure: 'Basınç', material: 'Malzeme',
  closeValve: 'Vanayı kapat', openValve: 'Vanayı aç', noValve: 'Ana besleme hattı; vanası yok.',
  valveHint: 'Vana kapanınca aşağı akıştaki bölge beslenemez; açık kayıtlar izole olur.',
  affected: 'Etkilenen bölge', noFlow: 'Su kesildi', households: 'abone',
  leaksOnPipe: 'Bu hattaki kayıtlar', noLeaksOnPipe: 'Bu hatta kayıt yok.',
  recordForPipe: 'Bu hat için kayıt aç',
  auditEyebrow: 'DENETİM İZİ', auditTitle: 'Vana ve durum günlüğü', auditLead: 'Her vana işlemi ve durum geçişi zaman ve rol adıyla yazılır.',
  showAll: 'Tümünü gör', showLess: 'Son 8 işlem', noAudit: 'Henüz işlem yok.',

  /* bölgeler */
  zonesEyebrow: 'ÖLÇÜM BÖLGELERİ', zonesTitle: 'Bölge basınç ve tüketim dengesi',
  zonesLead: 'Her bölgenin son yedi gece ölçümü; düşük basınç eşiğinin altına inen bölge önce görünür.',
  target: 'Hedef', threshold: 'Eşik', nightFlow: 'Gece debisi', demand: 'Günlük tüketim', share: 'Şebeke payı',
  lowPressure: 'Düşük basınç', enterReading: 'Ölçüm gir', zoneSettings: 'Ayarlar', last7: 'Son 7 gece',
  readingsEyebrow: 'ÖLÇÜM GÜNLÜĞÜ', readingsTitle: 'Son ölçümler', zone: 'Bölge', time: 'Zaman', noReadings: 'Henüz ölçüm yok.',
  belowThreshold: 'eşiğin altında', aboveTarget: 'hedefin üzerinde', atTarget: 'hedefte',

  /* kayıt listesi */
  leaksEyebrow: 'KAYIP SİCİLİ', leaksTitle: 'Kayıp nerede, ne kadar?',
  leaksLead: 'Gece debisi, basınç sapması, saha bildirimi ve abone şikâyeti tek kayıt akışında; durum geçişleri şemayı ve KPI’ları anında günceller.',
  search: 'Ara', searchHint: 'Başlık, hat, açıklama…', allSeverities: 'Tüm şiddetler', allStatuses: 'Tüm durumlar', allPipes: 'Tüm hatlar',
  severity: 'Şiddet', status: 'Durum', line: 'Hat', record: 'Kayıt', source: 'Kaynak', estLoss: 'Tahmini kayıp', reported: 'Bildirim',
  actions: 'İşlemler', openOnSchema: 'Şemada aç', edit: 'Düzenle', remove: 'Sil',
  totalEstimate: 'Aktif kayıtların toplam tahmini kaybı', recordsShown: 'kayıt',
  emptyLeaks: 'Kayıt bulunamadı', emptyLeaksHint: 'Filtreleri gevşetin ya da yeni bir kayıp kaydı açın.',
  clearFilters: 'Filtreleri temizle',
  open: 'Açık', isolated: 'İzole', repairing: 'Onarımda', repaired: 'Onarıldı',
  watch: 'İzlemede', high: 'Yüksek', critical: 'Kritik',
  srcNightFlow: 'Gece debisi analizi', srcField: 'Saha bildirimi', srcPressure: 'Basınç sapması', srcComplaint: 'Abone şikâyeti',
  isolate: 'İzole et', closeRepaired: 'Onarıldı olarak kapat', reopen: 'Yeniden aç', markOnsite: 'Sahada', complete: 'Tamamla',
  summaryOpen: 'Açık', summaryIsolated: 'İzole', summaryRepairing: 'Onarımda', summaryRepaired30: 'Son 30 günde onarıldı',

  /* onarımlar */
  repairsEyebrow: 'İŞ EMİRLERİ', repairsTitle: 'Hangi ekip nerede, ne zaman?',
  repairsLead: 'Atanan onarımlar planlı → sahada → tamamlandı akışında ilerler; tamamlanınca kayıt onarıldı olur, vana açılır, bölge yeniden beslenir.',
  workOrder: 'İş emri', crew: 'Ekip', planned: 'Planlanan', planned_: 'Planlı', onsite: 'Sahada', done: 'Tamamlandı',
  noRepairs: 'Atanmış onarım yok', noRepairsHint: 'İzole edilmiş bir kayda ekip atayarak başlayın.',
  today: 'Bugün', yesterday: 'Dün', tomorrow: 'Yarın', overdue: 'gecikti',

  /* formlar */
  newLeak: 'Yeni kayıp kaydı', editLeak: 'Kaydı düzenle', title: 'Başlık', note: 'Açıklama',
  nightFlowField: 'Gece debisi', estLossField: 'Tahmini kayıp', titleHint: 'Örn. Gece debisi beklenenin üzerinde',
  noteHint: 'Nerede, ne gözlendi, hangi ölçüme dayanıyor?', save: 'Kaydet', cancel: 'Vazgeç', create: 'Kaydı aç',
  required: 'Bu alan zorunlu.', positive: 'Sıfırdan büyük olmalı.',
  assignTitle: 'Ekip ata', plannedDate: 'Planlanan tarih', leakField: 'Kayıp kaydı', assign: 'İş emri oluştur',
  noAssignable: 'Ekip atanabilecek açık ya da izole kayıt yok.',
  closeTitle: 'Onarımı kapat', actualLoss: 'Gerçekleşen kayıp', repairNote: 'Onarım notu', repairNoteHint: 'Ne yapıldı, ne değiştirildi?',
  closeAction: 'Onarıldı olarak kapat',
  readingTitle: 'Ölçüm gir', pressureField: 'Basınç', readingTime: 'Tarih ve saat', addReadingAction: 'Ölçümü kaydet',
  settingsTitle: 'Bölge ayarları', targetField: 'Hedef basınç', thresholdField: 'Düşük basınç eşiği', householdsField: 'Abone sayısı',
  thresholdRule: 'Eşik hedeften küçük olmalı.',
  removeTitle: 'Kaydı sil', removeHint: 'Kayıt ve bağlı iş emri silinir; bildirimden geri alabilirsiniz.',

  /* bildirimler */
  undo: 'Geri al', reverted: 'İşlem geri alındı.', resetDone: 'Demo verisi başlangıç durumuna getirildi.',
  nLeakCreated: 'Kayıp kaydı açıldı; hat şemada işaretlendi.', nLeakUpdated: 'Kayıt güncellendi.', nLeakRemoved: 'Kayıt silindi.',
  nValveClosed: 'Vana kapatıldı', nValveOpened: 'Vana açıldı', nIsolated: 'Kayıt izole edildi.',
  nAssigned: 'İş emri oluşturuldu.', nOnsite: 'Ekip sahada olarak işaretlendi.', nClosed: 'Onarım kapatıldı; hat normale döndü.',
  nReopened: 'Kayıt yeniden açıldı.', nReading: 'Ölçüm kaydedildi.', nSettings: 'Bölge ayarları güncellendi.',
  cutWarning: 'bölge beslenemiyor', fedAgain: 'yeniden beslendi'
}

const EN: typeof TR = {
  brand: 'Debi', tagline: 'Water Loss Control', reset: 'Reset demo', lang: 'Language', nav: 'Product navigation',
  network: 'Network', zones: 'Zones', leaks: 'Loss records', repairs: 'Repairs',
  addLeak: 'Add loss record', addReading: 'Enter reading', assignCrew: 'Assign crew',

  netTitle: 'Where does the supplied water actually go?',
  netLead: 'Flow, pressure and loss from reservoir to district in one view; closing a valve shows the affected zone and closing a record moves the KPIs instantly.',
  supplied: 'Supplied', billed: 'Billed', loss: 'Non-revenue water', lossRate: 'Loss rate',
  openLeaks: 'Open records', isolatedPipes: 'Isolated lines',
  perDay: 'm³/day', perHour: 'm³/h', bar: 'bar',
  stageEyebrow: 'LIVE SCHEMATIC', layout: 'Network schematic',
  legendNormal: 'Normal flow', legendLeak: 'Active loss', legendClosed: 'Valve closed',
  pipeAria: 'Inspect line', inspectorEyebrow: 'SELECTED LINE',
  flow: 'Flow', diameter: 'Diameter', laid: 'Laid', pressure: 'Pressure', material: 'Material',
  closeValve: 'Close valve', openValve: 'Open valve', noValve: 'Main feed line; no valve.',
  valveHint: 'Closing the valve cuts the downstream zone; open records on the line become isolated.',
  affected: 'Affected zone', noFlow: 'Supply cut', households: 'households',
  leaksOnPipe: 'Records on this line', noLeaksOnPipe: 'No records on this line.',
  recordForPipe: 'Open a record for this line',
  auditEyebrow: 'AUDIT TRAIL', auditTitle: 'Valve and status log', auditLead: 'Every valve operation and status change is written with time and role.',
  showAll: 'Show all', showLess: 'Last 8 entries', noAudit: 'No activity yet.',

  zonesEyebrow: 'DISTRICT METERED AREAS', zonesTitle: 'Zone pressure and demand balance',
  zonesLead: 'The last seven night readings per zone; a zone that drops below its low-pressure threshold comes first.',
  target: 'Target', threshold: 'Threshold', nightFlow: 'Night flow', demand: 'Daily demand', share: 'Share of supply',
  lowPressure: 'Low pressure', enterReading: 'Enter reading', zoneSettings: 'Settings', last7: 'Last 7 nights',
  readingsEyebrow: 'READING LOG', readingsTitle: 'Latest readings', zone: 'Zone', time: 'Time', noReadings: 'No readings yet.',
  belowThreshold: 'below threshold', aboveTarget: 'above target', atTarget: 'on target',

  leaksEyebrow: 'LOSS REGISTER', leaksTitle: 'Where is the loss, and how much?',
  leaksLead: 'Night flow, pressure drift, field reports and customer complaints in one feed; status changes update the schematic and KPIs instantly.',
  search: 'Search', searchHint: 'Title, line, note…', allSeverities: 'All severities', allStatuses: 'All statuses', allPipes: 'All lines',
  severity: 'Severity', status: 'Status', line: 'Line', record: 'Record', source: 'Source', estLoss: 'Est. loss', reported: 'Reported',
  actions: 'Actions', openOnSchema: 'Open on schematic', edit: 'Edit', remove: 'Delete',
  totalEstimate: 'Total estimated loss of active records', recordsShown: 'records',
  emptyLeaks: 'No records found', emptyLeaksHint: 'Loosen the filters or open a new loss record.',
  clearFilters: 'Clear filters',
  open: 'Open', isolated: 'Isolated', repairing: 'In repair', repaired: 'Repaired',
  watch: 'Watch', high: 'High', critical: 'Critical',
  srcNightFlow: 'Night flow analysis', srcField: 'Field report', srcPressure: 'Pressure drift', srcComplaint: 'Customer complaint',
  isolate: 'Isolate', closeRepaired: 'Close as repaired', reopen: 'Reopen', markOnsite: 'On site', complete: 'Complete',
  summaryOpen: 'Open', summaryIsolated: 'Isolated', summaryRepairing: 'In repair', summaryRepaired30: 'Repaired in 30 days',

  repairsEyebrow: 'WORK ORDERS', repairsTitle: 'Which crew is where, and when?',
  repairsLead: 'Assigned repairs move planned → on site → completed; completion marks the record repaired, opens the valve and restores the zone.',
  workOrder: 'Work order', crew: 'Crew', planned: 'Planned', planned_: 'Planned', onsite: 'On site', done: 'Completed',
  noRepairs: 'No repairs assigned', noRepairsHint: 'Start by assigning a crew to an isolated record.',
  today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow', overdue: 'overdue',

  newLeak: 'New loss record', editLeak: 'Edit record', title: 'Title', note: 'Note',
  nightFlowField: 'Night flow', estLossField: 'Estimated loss', titleHint: 'e.g. Night flow above expected',
  noteHint: 'Where, what was observed, which reading supports it?', save: 'Save', cancel: 'Cancel', create: 'Open record',
  required: 'This field is required.', positive: 'Must be greater than zero.',
  assignTitle: 'Assign crew', plannedDate: 'Planned date', leakField: 'Loss record', assign: 'Create work order',
  noAssignable: 'No open or isolated record is available for assignment.',
  closeTitle: 'Close repair', actualLoss: 'Actual loss', repairNote: 'Repair note', repairNoteHint: 'What was done, what was replaced?',
  closeAction: 'Close as repaired',
  readingTitle: 'Enter reading', pressureField: 'Pressure', readingTime: 'Date and time', addReadingAction: 'Save reading',
  settingsTitle: 'Zone settings', targetField: 'Target pressure', thresholdField: 'Low-pressure threshold', householdsField: 'Households',
  thresholdRule: 'Threshold must be below the target.',
  removeTitle: 'Delete record', removeHint: 'The record and its work order are removed; you can undo from the notice.',

  undo: 'Undo', reverted: 'Action reverted.', resetDone: 'Demo data restored.',
  nLeakCreated: 'Loss record opened; the line is marked on the schematic.', nLeakUpdated: 'Record updated.', nLeakRemoved: 'Record deleted.',
  nValveClosed: 'Valve closed', nValveOpened: 'Valve opened', nIsolated: 'Record isolated.',
  nAssigned: 'Work order created.', nOnsite: 'Crew marked on site.', nClosed: 'Repair closed; the line is back to normal.',
  nReopened: 'Record reopened.', nReading: 'Reading saved.', nSettings: 'Zone settings updated.',
  cutWarning: 'zone without supply', fedAgain: 'supply restored'
}

export const text = { TR, EN } as const
export type Copy = typeof TR
