import type { UptimeState } from './types'

const now = Date.now()
const isoAgo = (minutes:number) => new Date(now - minutes * 60_000).toISOString()

/* Gecmis 89 gunun gunluk kesinti maliyeti (TRY). Sabit bir tohumla uretilir:
   her acilista ayni seri cikar, grafik rastgele ziplamaz. */
const costHistory = Array.from({length:89},(_,index)=>{
  const wave = Math.sin(index/6.2)*0.28 + Math.sin(index/2.1)*0.12
  const weekend = index % 7 === 5 || index % 7 === 6 ? -0.34 : 0
  const drift = -index/560
  return Math.round(78000 * (1 + wave + weekend + drift))
})

export const createUptimeSeed = ():UptimeState => ({
  costHistory,
  assets:[
    {id:'asset-cnc-01',code:'CNC-01',name:'CNC İşleme Merkezi 01',model:'VMC-1100',manufacturer:'Demo Machine Tools',category:'Machining',facility:'Ankara Plant',zone:'Machining',status:'running',criticality:'high',health:94,hourlyCost:24000,ratedPower:32,temperature:61.8,vibration:2.1,rpm:6840,energy:25.2,serialNumber:'CMX-AN-10184',installationDate:'12.04.2021',position:{x:12,y:22}},
    {id:'asset-cnc-02',code:'CNC-02',name:'CNC İşleme Merkezi 02',model:'VMC-1100',manufacturer:'Demo Machine Tools',category:'Machining',facility:'Ankara Plant',zone:'Machining',status:'running',criticality:'high',health:91,hourlyCost:24000,ratedPower:32,temperature:64.1,vibration:2.4,rpm:6720,energy:26.1,serialNumber:'CMX-AN-10191',installationDate:'18.05.2021',position:{x:37,y:22}},
    {id:'asset-cnc-03',code:'CNC-03',name:'CNC İşleme Merkezi 03',model:'VMC-1100',manufacturer:'Demo Machine Tools',category:'Machining',facility:'Ankara Plant',zone:'Machining',status:'warning',criticality:'critical',health:68,hourlyCost:32000,ratedPower:34,temperature:73.6,vibration:4.4,rpm:6510,energy:30.8,serialNumber:'CMX-AN-10207',installationDate:'09.07.2021',position:{x:62,y:22}},
    {id:'asset-cnc-04',code:'CNC-04',name:'CNC Torna Merkezi 04',model:'TL-2500',manufacturer:'Demo Machine Tools',category:'Machining',facility:'Ankara Plant',zone:'Machining',status:'running',criticality:'high',health:88,hourlyCost:22500,ratedPower:29,temperature:63.2,vibration:2.6,rpm:5930,energy:23.6,serialNumber:'NLX-AN-04118',installationDate:'23.03.2022',position:{x:12,y:52}},
    {id:'asset-cnc-05',code:'CNC-05',name:'CNC İşleme Merkezi 05',model:'VMC-1100',manufacturer:'Demo Machine Tools',category:'Machining',facility:'Ankara Plant',zone:'Machining',status:'down',criticality:'critical',health:31,hourlyCost:32000,ratedPower:34,temperature:42.4,vibration:0,rpm:0,energy:1.4,serialNumber:'CMX-AN-10231',installationDate:'11.10.2021',downtimeStarted:now-134*60_000,position:{x:37,y:52}},
    {id:'asset-air-01',code:'AIR-COMP-01',name:'Ana Hava Kompresörü',model:'SC-75 VSD',manufacturer:'Demo Compressors',category:'Utilities',facility:'Ankara Plant',zone:'Utilities',status:'warning',criticality:'critical',health:74,hourlyCost:14500,ratedPower:75,temperature:78.4,vibration:3.8,rpm:2980,energy:68.9,serialNumber:'SC75-TR-8841',installationDate:'16.02.2020',position:{x:17,y:24}},
    {id:'asset-chiller-01',code:'CHILLER-01',name:'Proses Su Soğutucusu',model:'WC-30',manufacturer:'Demo Chillers',category:'Utilities',facility:'Ankara Plant',zone:'Utilities',status:'maintenance',criticality:'high',health:82,hourlyCost:9800,ratedPower:58,temperature:18.7,vibration:1.8,rpm:1420,energy:12.4,serialNumber:'WC30-77104',installationDate:'20.08.2019',position:{x:58,y:24}},
    {id:'asset-pack-01',code:'PACK-01',name:'Birincil Paketleme Hattı',model:'FP-2520',manufacturer:'Demo Packaging',category:'Packaging',facility:'Ankara Plant',zone:'Packaging',status:'running',criticality:'high',health:96,hourlyCost:18400,ratedPower:21,temperature:45.8,vibration:1.4,rpm:1260,energy:16.2,serialNumber:'SVE-PA-3021',installationDate:'04.04.2023',position:{x:15,y:28}},
    {id:'asset-pack-02',code:'PACK-02',name:'İkincil Paketleme Hattı',model:'FP-2520',manufacturer:'Demo Packaging',category:'Packaging',facility:'Ankara Plant',zone:'Packaging',status:'running',criticality:'medium',health:92,hourlyCost:12600,ratedPower:19,temperature:44.2,vibration:1.6,rpm:1190,energy:14.8,serialNumber:'SVE-PA-3034',installationDate:'10.05.2023',position:{x:58,y:28}},
    {id:'asset-robot-01',code:'ROBOT-01',name:'Montaj Robotu 01',model:'IR-6700',manufacturer:'Demo Robotics',category:'Assembly',facility:'Ankara Plant',zone:'Assembly',status:'running',criticality:'high',health:89,hourlyCost:21000,ratedPower:16,temperature:49.1,vibration:1.9,rpm:2380,energy:11.6,serialNumber:'IRB67-41028',installationDate:'14.06.2022',position:{x:18,y:26}},
    {id:'asset-robot-02',code:'ROBOT-02',name:'Montaj Robotu 02',model:'IR-6700',manufacturer:'Demo Robotics',category:'Assembly',facility:'Ankara Plant',zone:'Assembly',status:'offline',criticality:'medium',health:86,hourlyCost:8900,ratedPower:16,temperature:23.1,vibration:0,rpm:0,energy:0,serialNumber:'IRB67-41035',installationDate:'14.06.2022',position:{x:58,y:26}},
    {id:'asset-conveyor-01',code:'CONVEYOR-01',name:'Ana Transfer Konveyörü',model:'TC-800',manufacturer:'Demo Conveyors',category:'Material Handling',facility:'Ankara Plant',zone:'Warehouse',status:'running',criticality:'medium',health:90,hourlyCost:7400,ratedPower:11,temperature:38.4,vibration:2.2,rpm:860,energy:7.8,serialNumber:'MCS-TR-20241',installationDate:'08.01.2020',position:{x:18,y:35}}
  ],
  workOrders:[
    {id:'wo-1842',number:'WO-2026-001842',assetId:'asset-cnc-05',title:'CNC-05 rulman değişimi',description:'Titreşim ve akustik inceleme sonrası mil tarafı rulman arızası doğrulandı.',priority:'critical',status:'inProgress',technician:'Demo User 1',requestedAt:isoAgo(142),startedAt:isoAgo(119),estimatedMinutes:180,requiredPartId:'part-6205',usedParts:[],laborCost:0,externalCost:0},
    {id:'wo-1849',number:'WO-2026-001849',assetId:'asset-cnc-03',title:'Artan mil titreşimini incele',description:'Titreşim yedi günlük referansın %29 üzerine çıktı.',priority:'high',status:'assigned',technician:'Demo Kullanıcı 13',requestedAt:isoAgo(68),estimatedMinutes:75,usedParts:[],laborCost:0,externalCost:0},
    {id:'wo-1853',number:'WO-2026-001853',assetId:'asset-air-01',title:'Kompresör çıkış sıcaklığı kontrolü',description:'Çıkış sıcaklığı tercih edilen çalışma bandının üzerinde seyrediyor.',priority:'high',status:'open',technician:'Unassigned',requestedAt:isoAgo(31),estimatedMinutes:50,usedParts:[],laborCost:0,externalCost:0},
    {id:'wo-1838',number:'WO-2026-001838',assetId:'asset-chiller-01',title:'Çeyreklik soğutma grubu bakımı',description:'Planlı kontrol, filtre değişimi ve soğutucu akışkan kontrolü.',priority:'medium',status:'inProgress',technician:'Demo User 3',requestedAt:isoAgo(310),startedAt:isoAgo(74),estimatedMinutes:150,usedParts:[],laborCost:180,externalCost:0},
    {id:'wo-1827',number:'WO-2026-001827',assetId:'asset-pack-02',title:'Fotosel hizalama düzeltmesi',description:'Besleme girişindeki kesintili ürün algılamasını düzelt.',priority:'medium',status:'waitingForPart',technician:'Demo User 2',requestedAt:isoAgo(880),estimatedMinutes:90,requiredPartId:'part-sensor-pe',usedParts:[],laborCost:0,externalCost:0},
    {id:'wo-1811',number:'WO-2026-001811',assetId:'asset-robot-01',title:'Robot bilek yağlaması',description:'Planlı yağlama tamamlandı.',priority:'low',status:'completed',technician:'Demo User 1',requestedAt:isoAgo(2880),startedAt:isoAgo(2760),completedAt:isoAgo(2695),estimatedMinutes:80,actualMinutes:65,usedParts:[{partId:'part-grease',quantity:1,unitCostSnapshot:48,usedAt:isoAgo(2700)}],laborCost:95,externalCost:0,rootCause:'Preventive maintenance',resolution:'Lubrication points cleaned and replenished.'}
  ],
  parts:[
    {id:'part-6205',sku:'BRG-6205-2RS',name:'6205-2RS rulman',manufacturer:'Demo Bearings',unitCost:2850,onHand:4,reserved:1,minStock:3,leadTimeDays:4,location:'A-03-12'},
    {id:'part-sensor-pe',sku:'SNS-PE-18-PNP',name:'M18 fotoelektrik sensör',manufacturer:'Demo Sensors',unitCost:4600,onHand:0,reserved:0,minStock:2,leadTimeDays:7,location:'B-01-08'},
    {id:'part-belt-a42',sku:'BLT-A42-IND',name:'A42 endüstriyel tahrik kayışı',manufacturer:'Demo Belts',unitCost:1950,onHand:7,reserved:0,minStock:4,leadTimeDays:3,location:'A-02-04'},
    {id:'part-filter-sc75',sku:'FLT-SC75-OIL',name:'SC75 yağ filtresi seti',manufacturer:'Demo Compressors',unitCost:7400,onHand:2,reserved:1,minStock:2,leadTimeDays:9,location:'C-04-02'},
    {id:'part-grease',sku:'LUB-EP2-400',name:'EP2 rulman gresi 400 g',manufacturer:'Demo Lubricants',unitCost:1280,onHand:14,reserved:0,minStock:6,leadTimeDays:2,location:'A-01-06'}
  ],
  failures:[
    {id:'failure-1058',assetId:'asset-cnc-05',severity:'critical',symptom:'Durdu',title:'Anormal ses sonrası mil durdu',description:'Operatör metalik ses ve ardından mil duruşu bildirdi. Rulman hasarı doğrulandı.',observedAt:isoAgo(143),reportedBy:'Demo Kullanıcı 12',status:'acknowledged'},
    {id:'failure-1061',assetId:'asset-cnc-03',severity:'high',symptom:'Titreşim',title:'Titreşim normal çalışma bandının üzerinde',description:'Titreşim yedi günlük referansa göre %29 arttı.',observedAt:isoAgo(72),reportedBy:'Demo Kullanıcı 2',status:'acknowledged'},
    {id:'failure-1064',assetId:'asset-air-01',severity:'high',symptom:'Aşırı ısınma',title:'Çıkış sıcaklığı uyarısı',description:'Sıcaklık 12 dakika boyunca 78 °C üzerinde kaldı.',observedAt:isoAgo(34),reportedBy:'Telemetri motoru',status:'open'}
  ],
  timeline:[
    {id:'tl-01',assetId:'asset-cnc-05',type:'status',title:'Ekipman durumu Arızalı oldu',description:'Kesinti kaydı, o anki saatlik maliyetle otomatik açıldı.',occurredAt:isoAgo(134),actor:'UptimeOS'},
    {id:'tl-02',assetId:'asset-cnc-05',type:'failure',title:'Rulman arızası bildirildi',description:'Operatör metalik ses ve mil duruşu bildirdi.',occurredAt:isoAgo(143),actor:'Demo Kullanıcı 12'},
    {id:'tl-03',assetId:'asset-cnc-05',type:'workOrder',title:'İş emri WO-2026-001842 oluşturuldu',description:'Arıza kaydından kritik rulman değişimi iş emri açıldı.',occurredAt:isoAgo(142),actor:'Demo Kullanıcı 3'},
    {id:'tl-04',assetId:'asset-cnc-05',type:'assignment',title:'Demo User 1 atandı',description:'Teknisyen kritik iş emrini kabul etti.',occurredAt:isoAgo(126),actor:'Demo Kullanıcı 3'},
    {id:'tl-05',assetId:'asset-cnc-05',type:'maintenance',title:'Bakım başladı',description:'Enerji kesme-etiketleme doğrulandı, mil incelemesi başladı.',occurredAt:isoAgo(119),actor:'Demo User 1'},
    {id:'tl-06',assetId:'asset-cnc-03',type:'sensor',title:'Titreşim uyarısı tetiklendi',description:'Ölçülen 4,4 mm/s değeri 4,0 mm/s uyarı eşiğini aştı.',occurredAt:isoAgo(72),actor:'Telemetry Engine'}
  ],
  lastUpdated:new Date(now).toISOString()
})
