import type { PurchaseOrder, Requisition, SupplierOffer } from './types'
import { at } from './scenarioDate'

export const seedRequisitions: Requisition[] = [
  {
    id:'req-26041', projectId:'prj-marmara', code:'SAT-26041', title:'Betonarme ve çelik imalat malzemeleri', department:'Saha Operasyonları', requester:'Demo Kullanıcı 2', priority:'Yüksek', status:'Karar Bekliyor', requestDate:at('2026-08-04'), neededDate:at('2026-08-24'), costCenter:'MUK-STR-01', deliveryLocation:'Gebze Şantiyesi · Ana malzeme kabul alanı', description:'Ağustos üretim planındaki betonarme ve çelik konstrüksiyon imalatları için malzeme tedariki.',
    lines:[
      { id:'rl-01', estimateNodeId:'mi-02', code:'01.01.002', description:'B420C nervürlü donatı çeliği', quantity:180, unit:'ton', neededDate:at('2026-08-22'), technicalNote:'12–32 mm karma çap; fabrika test sertifikası zorunlu.' },
      { id:'rl-02', estimateNodeId:'mi-04', code:'01.02.001', description:'S355 yapısal çelik profil ve levha', quantity:95, unit:'ton', neededDate:at('2026-08-28'), technicalNote:'EN 10025-2 uygunluk ve 3.1 malzeme sertifikası.' },
      { id:'rl-03', code:'D-014', description:'Kaynak sarf malzemesi paketi', quantity:320, unit:'kutu', neededDate:at('2026-08-20'), technicalNote:'Bağımsız talep kalemi; keşif bağlantısı bulunmuyor.' }
    ]
  },
  {
    id:'req-26042', projectId:'prj-marmara', code:'SAT-26042', title:'Yangın pompa grubu ve kolektör ekipmanları', department:'Mekanik İşler', requester:'Demo Kullanıcı 1', priority:'Kritik', status:'Teklif Bekliyor', requestDate:at('2026-08-08'), neededDate:at('2026-09-12'), costCenter:'MUK-MEP-04', deliveryLocation:'Gebze Şantiyesi · Mekanik depo', description:'Yangın suyu sistemi ekipmanlarının teknik şartnameye uygun temini.',
    lines:[{ id:'rl-04', estimateNodeId:'mi-06', code:'02.01.002', description:'Yangın pompa grubu 750 GPM', quantity:2, unit:'set', neededDate:at('2026-09-12'), technicalNote:'Elektrikli + dizel + jokey pompa, pano ve test dahil.' }]
  },
  {
    id:'req-26051', projectId:'prj-baskent', code:'SAT-26051', title:'Cephe camı ve alüminyum profil paketi', department:'Cephe İşleri', requester:'Demo Kullanıcı 1', priority:'Normal', status:'Karar Bekliyor', requestDate:at('2026-08-01'), neededDate:at('2026-09-05'), costCenter:'BKY-FCD-02', deliveryLocation:'Çankaya Şantiyesi · B Blok stok sahası', description:'Cephe mock-up onayı sonrasında birinci faz malzeme siparişi.',
    lines:[{ id:'rl-05', estimateNodeId:'bi-02', code:'01.002', description:'Güneş kontrollü lamine cephe camı', quantity:1850, unit:'m²', neededDate:at('2026-09-05') }]
  },
  {
    id:'req-26061', projectId:'prj-ege', code:'SAT-26061', title:'Prefabrik çatı kirişi tedariki', department:'Üstyapı', requester:'Demo Kullanıcı 2', priority:'Yüksek', status:'Siparişe Dönüştü', requestDate:at('2026-07-27'), neededDate:at('2026-08-30'), costCenter:'ELM-PRF-03', deliveryLocation:'Kemalpaşa Şantiyesi · Montaj aksı C', description:'C–F aksları prefabrik çatı kirişi üretim ve sevki.',
    lines:[{ id:'rl-06', estimateNodeId:'ei-03', code:'02.002', description:'Öngerilmeli prefabrik çatı kirişi', quantity:42, unit:'adet', neededDate:at('2026-08-30') }]
  },
  {
    id:'req-26043', projectId:'prj-marmara', code:'SAT-26043', title:'Geçici enerji dağıtım ve saha aydınlatma paketi', department:'Elektrik İşleri', requester:'Demo Kullanıcı 5', priority:'Normal', status:'Taslak', requestDate:at('2026-08-11'), neededDate:at('2026-08-31'), costCenter:'MUK-ELC-07', deliveryLocation:'Gebze Şantiyesi · Elektrik depo', description:'Yeni üretim holü mobilizasyon alanlarının geçici enerji ihtiyacı.',
    lines:[{ id:'rl-07', estimateNodeId:'mi-07', code:'D-001', description:'Geçici şantiye enerji dağıtım panoları', quantity:6, unit:'adet', neededDate:at('2026-08-31') },{ id:'rl-08', code:'D-018', description:'IP66 LED saha projektörü 200W', quantity:48, unit:'adet', neededDate:at('2026-08-31') }]
  },
  {
    id:'req-26052', projectId:'prj-baskent', code:'SAT-26052', title:'Numune daire sabit mobilya işleri', department:'İnce İşler', requester:'Demo Kullanıcı 1', priority:'Normal', status:'Teklif Bekliyor', requestDate:at('2026-08-09'), neededDate:at('2026-09-18'), costCenter:'BKY-ARC-08', deliveryLocation:'Çankaya Şantiyesi · A Blok numune katı', description:'Satış ve teknik onay süreci için iki numune dairenin sabit mobilyaları.',
    lines:[{ id:'rl-09', estimateNodeId:'bi-03', code:'D-001', description:'Numune daire mutfak tezgâhı', quantity:18, unit:'mtül', neededDate:at('2026-09-18') },{ id:'rl-10', code:'D-021', description:'Lake kapaklı mutfak dolabı', quantity:2, unit:'takım', neededDate:at('2026-09-18') }]
  },
  {
    id:'req-26062', projectId:'prj-ege', code:'SAT-26062', title:'Zemin iyileştirme kalite kontrol hizmetleri', department:'Kalite Kontrol', requester:'Demo Kullanıcı 2', priority:'Kritik', status:'Taslak', requestDate:at('2026-08-12'), neededDate:at('2026-08-19'), costCenter:'ELM-QA-01', deliveryLocation:'Kemalpaşa Şantiyesi · Zemin imalat sahası', description:'Jet grout imalatları için bağımsız laboratuvar ve saha deney hizmetleri.',
    lines:[{ id:'rl-11', code:'SRV-009', description:'Karot numunesi basınç dayanım testi', quantity:84, unit:'adet', neededDate:at('2026-08-19') },{ id:'rl-12', code:'SRV-010', description:'Süreklilik ve çap kontrolü saha testi', quantity:24, unit:'adet', neededDate:at('2026-08-19') }]
  }
]

export const seedOffers: SupplierOffer[] = [
  { id:'off-01', requisitionId:'req-26041', supplier:'Demo Metals', offerNo:'TKL-8841', currency:'TRY', paymentTerm:'60 gün', validityDate:at('2026-08-25'), deliveryTerm:'Şantiye teslim', score:92, lines:[
    { requisitionLineId:'rl-01', unitPrice:28650, offeredQuantity:180, leadDays:8, technicalStatus:'Uygun' },
    { requisitionLineId:'rl-02', unitPrice:67200, offeredQuantity:95, leadDays:18, technicalStatus:'Uygun' },
    { requisitionLineId:'rl-03', unitPrice:1960, offeredQuantity:320, leadDays:5, technicalStatus:'Uygun' }
  ]},
  { id:'off-02', requisitionId:'req-26041', supplier:'Demo Steel Industries', offerNo:'NS-2026-119', currency:'TRY', paymentTerm:'45 gün', validityDate:at('2026-08-22'), deliveryTerm:'Şantiye teslim', score:88, lines:[
    { requisitionLineId:'rl-01', unitPrice:29100, offeredQuantity:120, leadDays:6, technicalStatus:'Uygun' },
    { requisitionLineId:'rl-02', unitPrice:65800, offeredQuantity:70, leadDays:14, technicalStatus:'Uygun' },
    { requisitionLineId:'rl-03', unitPrice:1880, offeredQuantity:200, leadDays:7, technicalStatus:'Koşullu' }
  ]},
  { id:'off-03', requisitionId:'req-26041', supplier:'Demo Supply Co.', offerNo:'VX-4419', currency:'TRY', paymentTerm:'30 gün', validityDate:at('2026-08-28'), deliveryTerm:'Depo teslim', score:79, lines:[
    { requisitionLineId:'rl-01', unitPrice:27980, offeredQuantity:90, leadDays:12, technicalStatus:'Koşullu' },
    { requisitionLineId:'rl-02', unitPrice:68950, offeredQuantity:95, leadDays:9, technicalStatus:'Uygun' },
    { requisitionLineId:'rl-03', unitPrice:2050, offeredQuantity:320, leadDays:4, technicalStatus:'Uygun' }
  ]},
  { id:'off-04', requisitionId:'req-26051', supplier:'Demo Wall Systems', offerNo:'CW-6620', currency:'TRY', paymentTerm:'60 gün', validityDate:at('2026-08-30'), deliveryTerm:'Şantiye teslim', score:91, lines:[{ requisitionLineId:'rl-05', unitPrice:3180, offeredQuantity:1850, leadDays:21, technicalStatus:'Uygun' }] },
  { id:'off-05', requisitionId:'req-26051', supplier:'Demo Glass Europe', offerNo:'GE-1188', currency:'TRY', paymentTerm:'45 gün', validityDate:at('2026-08-27'), deliveryTerm:'Fabrika teslim', score:86, lines:[{ requisitionLineId:'rl-05', unitPrice:3060, offeredQuantity:1500, leadDays:28, technicalStatus:'Uygun' }] }
]

export const seedOrders: PurchaseOrder[] = [
  { id:'po-26088', projectId:'prj-ege', requisitionId:'req-26061', code:'SİP-26088', supplier:'Demo Prefabrik', currency:'TRY', orderDate:at('2026-08-02'), deliveryDate:at('2026-08-30'), status:'Tedarikçiye İletildi', total:9_408_000, decisionNote:'Teknik yeterlilik ve montaj programı birlikte değerlendirilmiştir.', lines:[{ id:'pol-01', requisitionLineId:'rl-06', description:'Öngerilmeli prefabrik çatı kirişi', quantity:42, unit:'adet', unitPrice:224000, amount:9_408_000 }] }
]
