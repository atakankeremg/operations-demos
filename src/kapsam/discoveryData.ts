import type { Estimate } from './types'
import { atDisplay } from './scenarioDate'

export const seedEstimates: Estimate[] = [
  {
    id: 'est-marmara-r4', projectId: 'prj-marmara', code: 'KFS-2601', name: 'Ana Uygulama Keşfi', revision: 4,
    status: 'Kontrolde', updatedAt: '12.08.2026', preparedBy: 'Demo Kullanıcı 2',
    estimateType:'Uygulama Keşfi', basisDate:atDisplay('01.08.2026'), validUntil:atDisplay('31.12.2026'), currency:'TRY', approvedBy:'Demo Kullanıcı 1', contingencyRate:4.5,
    description:'Ana sözleşme kapsamındaki yapısal, mekanik ve geçici saha imalatlarının kontrol bütçesi.',
    nodes: [
      { id:'mg-01', parentId:null, kind:'group', code:'01', name:'İnşaat İşleri' },
      { id:'mg-02', parentId:'mg-01', kind:'group', code:'01.01', name:'Betonarme İmalatları' },
      { id:'mi-01', parentId:'mg-02', kind:'item', code:'01.01.001', name:'C30/37 hazır beton temini ve dökümü', description:'Pompa, vibrasyon ve kür işlemleri dahil.', unit:'m³', quantity:8420, unitPrice:3125, subcontractor:'Demo Beton', progress:67, procurementState:'Siparişe bağlandı' },
      { id:'mi-02', parentId:'mg-02', kind:'item', code:'01.01.002', name:'B420C nervürlü donatı çeliği', description:'Kesme, bükme, bindirme ve montaj fireleri dahil.', unit:'ton', quantity:1280, unitPrice:29450, subcontractor:'Demo Çelik Sistemleri', progress:58, procurementState:'Siparişe bağlandı' },
      { id:'mi-03', parentId:'mg-02', kind:'item', code:'01.01.003', name:'Plywood yüzeyli kalıp sistemi', unit:'m²', quantity:26400, unitPrice:685, subcontractor:'Demo Kalıp Yapı', progress:71, procurementState:'Teklif toplandı' },
      { id:'mg-03', parentId:'mg-01', kind:'group', code:'01.02', name:'Çelik Konstrüksiyon' },
      { id:'mi-04', parentId:'mg-03', kind:'item', code:'01.02.001', name:'S355 yapısal çelik imalat ve montajı', unit:'ton', quantity:920, unitPrice:68400, subcontractor:'Demo Çelik Sistemleri', progress:42, procurementState:'Talep açıldı' },
      { id:'mg-04', parentId:null, kind:'group', code:'02', name:'Mekanik Tesisat' },
      { id:'mg-05', parentId:'mg-04', kind:'group', code:'02.01', name:'Yangın Tesisatı' },
      { id:'mi-05', parentId:'mg-05', kind:'item', code:'02.01.001', name:'Sprinkler borulama ve askı sistemi', unit:'m', quantity:18600, unitPrice:945, subcontractor:'Demo Mekanik', progress:28, procurementState:'Teklif toplandı' },
      { id:'mi-06', parentId:'mg-05', kind:'item', code:'02.01.002', name:'Yangın pompa grubu 750 GPM', unit:'set', quantity:2, unitPrice:2840000, subcontractor:'Demo Mekanik', progress:10, procurementState:'Talep açıldı' },
      { id:'mi-07', parentId:null, kind:'item', code:'D-001', name:'Geçici şantiye enerji dağıtım panoları', description:'Herhangi bir iş grubuna bağlı olmayan doğrudan keşif kalemi.', unit:'adet', quantity:14, unitPrice:128500, subcontractor:'Demo Elektrik', progress:86, procurementState:'Siparişe bağlandı' }
    ]
  },
  {
    id:'est-baskent-r2', projectId:'prj-baskent', code:'KFS-2602', name:'Cephe ve İnce İşler Keşfi', revision:2,
    status:'Taslak', updatedAt:atDisplay('10.08.2026'), preparedBy:'Demo Kullanıcı 1',
    estimateType:'Teklif Keşfi', basisDate:atDisplay('28.07.2026'), validUntil:atDisplay('30.09.2026'), currency:'TRY', approvedBy:'Demo Kullanıcı 2', contingencyRate:6,
    description:'Cephe sistemi, numune alanları ve ince iş paketlerinin teklif toplama ve bütçe kontrol keşfi.',
    nodes:[
      { id:'bg-01', parentId:null, kind:'group', code:'01', name:'Cephe Sistemleri' },
      { id:'bi-01', parentId:'bg-01', kind:'item', code:'01.001', name:'Taş yünü dolgulu alüminyum giydirme cephe', unit:'m²', quantity:12450, unitPrice:4860, subcontractor:'Demo Cephe', progress:12, procurementState:'Teklif toplandı' },
      { id:'bi-02', parentId:'bg-01', kind:'item', code:'01.002', name:'Güneş kontrollü lamine cephe camı', unit:'m²', quantity:7860, unitPrice:3240, subcontractor:'Demo Cephe', progress:8, procurementState:'Talep açıldı' },
      { id:'bi-03', parentId:null, kind:'item', code:'D-001', name:'Numune daire mutfak tezgâhı', unit:'mtül', quantity:18, unitPrice:7850, progress:100, procurementState:'Siparişe bağlandı' }
    ]
  },
  {
    id:'est-ege-r3', projectId:'prj-ege', code:'KFS-2603', name:'Zemin ve Prefabrik Keşfi', revision:3,
    status:'Onaylı', updatedAt:atDisplay('11.08.2026'), preparedBy:'Demo Kullanıcı 2',
    estimateType:'Kontrol Keşfi', basisDate:atDisplay('15.07.2026'), validUntil:atDisplay('15.01.2027'), currency:'TRY', approvedBy:'Demo Kullanıcı 1', contingencyRate:3.5,
    description:'Zemin iyileştirme ve prefabrik üstyapı imalatlarının onaylı maliyet ve miktar kontrol tabanı.',
    nodes:[
      { id:'eg-01', parentId:null, kind:'group', code:'01', name:'Zemin İyileştirme' },
      { id:'ei-01', parentId:'eg-01', kind:'item', code:'01.001', name:'Jet grout kolon imalatı Ø80 cm', unit:'m', quantity:32800, unitPrice:1180, subcontractor:'Demo Zemin', progress:49, procurementState:'Siparişe bağlandı' },
      { id:'eg-02', parentId:null, kind:'group', code:'02', name:'Prefabrik Üstyapı' },
      { id:'ei-02', parentId:'eg-02', kind:'item', code:'02.001', name:'Öngerilmeli prefabrik kolon', unit:'adet', quantity:286, unitPrice:168500, subcontractor:'Demo Prefabrik', progress:36, procurementState:'Siparişe bağlandı' },
      { id:'ei-03', parentId:'eg-02', kind:'item', code:'02.002', name:'Öngerilmeli çatı kirişi', unit:'adet', quantity:174, unitPrice:224000, subcontractor:'Demo Prefabrik', progress:22, procurementState:'Teklif toplandı' }
    ]
  }
]

export const unitOptions = ['adet', 'm', 'm²', 'm³', 'kg', 'ton', 'set', 'takım', 'gün', 'saat']
