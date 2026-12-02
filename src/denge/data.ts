import type { DengeState } from './types'

/* Kayıt zaman damgaları ekrana basılan hazır metinlerdi ve 14.08.2026'ya
   çakılıydı; üst çubuktaki saat ise canlı. Ziyaretçi bugün girdiğinde
   başlık bugünü, satırlar iki ay öncesini gösteriyordu. Damgalar artık
   bugünden türetilir: `stamp(0,…)` bugün, `stamp(-1,…)` dün. */
const pad = (value:number) => String(value).padStart(2,'0')
/* Gün farkı paylaşılan demo saatinden gelir; denge'nin damgaları ekrana
   hazır metin olduğu için clock'un toplu kaydırması onları yakalayamaz. */
const shifted = (dayOffset:number) => {
  const date = new Date()
  date.setDate(date.getDate() + dayOffset)
  return date
}
const stamp = (dayOffset:number, time:string) => {
  const date = shifted(dayOffset)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${time}`
}
/* Sıradaki çalışma yılsız gösterilir: "15.08 06:30" gibi */
const dayStamp = (dayOffset:number, time:string) => {
  const date = shifted(dayOffset)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)} ${time}`
}

export const seedDengeState:DengeState = {
  flows:[
    {id:'flw-001',name:'Stok bakiye mutabakatı',description:'WMS fiziksel stoklarını ERP depo bakiyeleriyle kalem bazında doğrular.',source:'WMS PostgreSQL',target:'SAP Business One',entity:'Stok kartı',mode:'SQL',schedule:'Her 15 dakika',status:'warning',successRate:98.72,records:18462,latency:42,lastRun:stamp(0,'09:42'),nextRun:'09:57',owner:'Demo Kullanıcı 9',mismatches:12},
    {id:'flw-002',name:'Cari hesap senkronizasyonu',description:'Müşteri ve tedarikçi ana verisini finans sistemleri arasında eşitler.',source:'SAP Business One',target:'Odoo Operations',entity:'Cari hesap',mode:'API',schedule:'Saatlik',status:'healthy',successRate:99.84,records:1248,latency:18,lastRun:stamp(0,'09:00'),nextRun:'10:00',owner:'Demo Kullanıcı 4',mismatches:2},
    {id:'flw-003',name:'E-Fatura durum akışı',description:'GİB yanıtlarını fatura kayıtlarına ve muhasebe iş akışına işler.',source:'GİB Gateway',target:'SAP Business One',entity:'E-Fatura',mode:'Webhook',schedule:'Olay bazlı',status:'failed',successRate:94.18,records:3864,latency:77,lastRun:stamp(0,'09:38'),nextRun:'Bekliyor',owner:'Demo Kullanıcı 6',mismatches:4},
    {id:'flw-004',name:'Banka hareketi aktarımı',description:'Şifreli banka ekstrelerini muhasebe hareket havuzuna hazırlar.',source:'Banka SFTP',target:'SAP Business One Finance',entity:'Banka hareketi',mode:'SFTP',schedule:'Günlük 06:30',status:'healthy',successRate:100,records:842,latency:24,lastRun:stamp(0,'06:31'),nextRun:dayStamp(1,'06:30'),owner:'Demo Kullanıcı 8',mismatches:0},
    {id:'flw-005',name:'Üretim maliyet merkezi',description:'Üretim emirlerinin masraf merkezi ve proje kırılımlarını taşır.',source:'Odoo Production',target:'MSSQL Reporting',entity:'Üretim emri',mode:'API',schedule:'Her 30 dakika',status:'healthy',successRate:99.51,records:6240,latency:31,lastRun:stamp(0,'09:30'),nextRun:'10:00',owner:'Demo Kullanıcı 7',mismatches:1},
    {id:'flw-006',name:'Personel organizasyon aktarımı',description:'Aktif çalışan ve organizasyon kırılımlarını yetkili sistemlere dağıtır.',source:'HR MSSQL',target:'Odoo Operations',entity:'Personel',mode:'SQL',schedule:'Günlük 05:00',status:'paused',successRate:99.93,records:612,latency:12,lastRun:stamp(-1,'05:02'),nextRun:'Manuel',owner:'Demo Kullanıcı 16',mismatches:0}
  ],
  pendingRecords:[
    {id:'pnd-001',system:'SAP Business One',category:'Satın alma faturası',reference:'AP-2026-04182',title:'Demo Construction Co.',itemCount:12,amount:486720,currency:'TRY',waitingSince:stamp(0,'08:42'),ageHours:1,reason:'Masraf merkezi eşleşmesi bekleniyor',status:'review',owner:'Demo Kullanıcı 4',flowId:'flw-002'},
    {id:'pnd-002',system:'SAP Business One',category:'Satış faturası',reference:'AR-2026-01944',title:'Demo Industries',itemCount:5,amount:218450,currency:'TRY',waitingSince:stamp(0,'07:18'),ageHours:3,reason:'Vergi kodu hedef sistemde doğrulanamadı',status:'blocked',owner:'Demo Kullanıcı 6',flowId:'flw-003'},
    {id:'pnd-003',system:'SAP Business One',category:'Cari kart',reference:'BP-008214',title:'Demo Engineering',itemCount:4,waitingSince:stamp(0,'09:05'),ageHours:1,reason:'Vergi dairesi değeri farklı',status:'waiting',owner:'Demo Kullanıcı 4',flowId:'flw-002'},
    {id:'pnd-004',system:'Odoo Operations',category:'Satın alma siparişi',reference:'PO-2026-00871',title:'Bakım sarf malzemeleri',itemCount:7,amount:96240,currency:'TRY',waitingSince:stamp(0,'08:54'),ageHours:1,reason:'Tedarikçi kartı aktarımı tamamlanmadı',status:'waiting',owner:'Demo Kullanıcı 9',flowId:'flw-002'},
    {id:'pnd-005',system:'Odoo Operations',category:'Üretim emri',reference:'MO-260814-031',title:'Steril dolum hattı üretimi',itemCount:3,waitingSince:stamp(0,'08:31'),ageHours:2,reason:'Maliyet merkezi kararı bekleniyor',status:'review',owner:'Demo Kullanıcı 7',flowId:'flw-005'},
    {id:'pnd-006',system:'GİB Gateway',category:'E-Fatura yanıtı',reference:'INV-2026-008418',title:'Gönderim zarfı yanıtları',itemCount:18,amount:734890,currency:'TRY',waitingSince:stamp(0,'09:38'),ageHours:1,reason:'Servis kota sınırı nedeniyle yanıt ertelendi',status:'blocked',owner:'Demo Kullanıcı 6',flowId:'flw-003'},
    {id:'pnd-007',system:'WMS PostgreSQL',category:'Stok hareketi',reference:'TRN-260814-117',title:'Ankara merkez depo transferi',itemCount:4,waitingSince:stamp(0,'09:16'),ageHours:1,reason:'Hedef depo kodu bulunamadı',status:'blocked',owner:'Demo Kullanıcı 9',flowId:'flw-001'},
    {id:'pnd-008',system:'WMS PostgreSQL',category:'Sayım farkı',reference:'CNT-260814-044',title:'İzmir hammadde deposu',itemCount:12,waitingSince:stamp(0,'09:42'),ageHours:1,reason:'ERP bakiyesi ile fiziksel stok farklı',status:'review',owner:'Demo Kullanıcı 9',flowId:'flw-001'},
    {id:'pnd-009',system:'Banka SFTP',category:'Banka hareketi',reference:'BNK-260814-0630',title:'Günlük ekstre paketi',itemCount:2,amount:1286400,currency:'TRY',waitingSince:stamp(0,'06:34'),ageHours:3,reason:'İki hareket için hesap kodu seçilmeli',status:'waiting',owner:'Demo Kullanıcı 8',flowId:'flw-004'},
    {id:'pnd-010',system:'MSSQL Reporting',category:'Raporlama kaydı',reference:'RPT-260814-0920',title:'Üretim maliyet özeti',itemCount:1,waitingSince:stamp(0,'09:20'),ageHours:1,reason:'Proje kırılımı eksik olduğu için veri karantinada',status:'waiting',owner:'Demo Kullanıcı 7',flowId:'flw-005'}
  ],
  discrepancies:[
    {id:'rec-1048',flowId:'flw-001',entity:'Stok kartı',recordKey:'STK-08-4412',field:'available_quantity',sourceValue:'1.284,00',targetValue:'1.272,00',severity:'critical',status:'review',detectedAt:stamp(0,'09:43'),owner:'Demo Kullanıcı 9'},
    {id:'rec-1047',flowId:'flw-003',entity:'E-Fatura',recordKey:'INV-2026-008418',field:'gib_status',sourceValue:'KABUL',targetValue:'BEKLIYOR',severity:'high',status:'open',detectedAt:stamp(0,'09:39'),owner:'Demo Kullanıcı 6'},
    {id:'rec-1046',flowId:'flw-002',entity:'Cari hesap',recordKey:'CR-001842',field:'tax_office',sourceValue:'Maslak',targetValue:'Büyük Mükellefler',severity:'medium',status:'open',detectedAt:stamp(0,'09:05'),owner:'Demo Kullanıcı 4'},
    {id:'rec-1045',flowId:'flw-001',entity:'Stok kartı',recordKey:'STK-03-1908',field:'warehouse_code',sourceValue:'ANK-02',targetValue:'ANK-MERKEZ',severity:'high',status:'review',detectedAt:stamp(0,'08:58'),owner:'Demo Kullanıcı 9'},
    {id:'rec-1044',flowId:'flw-005',entity:'Üretim emri',recordKey:'MO-260814-031',field:'cost_center',sourceValue:'PRD-410',targetValue:'PRD-401',severity:'medium',status:'open',detectedAt:stamp(0,'08:31'),owner:'Demo Kullanıcı 7'}
  ],
  failures:[
    {id:'err-801',flowId:'flw-003',runId:'RUN-260814-0938',code:'GIB-429',message:'Servis kota sınırı nedeniyle 18 belge yanıtı ertelendi.',recordCount:18,attempts:2,status:'waiting',detectedAt:stamp(0,'09:38')},
    {id:'err-800',flowId:'flw-001',runId:'RUN-260814-0915',code:'MAP-422',message:'Depo kodu hedef sözlüğünde bulunamadı.',recordCount:4,attempts:1,status:'waiting',detectedAt:stamp(0,'09:16')},
    {id:'err-799',flowId:'flw-005',runId:'RUN-260814-0900',code:'VAL-017',message:'Maliyet merkezi zorunlu alan doğrulamasını geçemedi.',recordCount:1,attempts:1,status:'resolved',detectedAt:stamp(0,'09:01')},
    {id:'err-798',flowId:'flw-002',runId:'RUN-260814-0800',code:'AUTH-401',message:'API erişim anahtarı otomatik yenilenerek akış sürdürüldü.',recordCount:1248,attempts:1,status:'resolved',detectedAt:stamp(0,'08:00')}
  ],
  mappings:[
    {id:'map-01',flowId:'flw-001',sourceField:'sku_code',targetField:'STOKKODU',transform:'trim · uppercase',required:true,version:6,status:'active'},
    {id:'map-02',flowId:'flw-001',sourceField:'available_quantity',targetField:'MIKTAR',transform:'decimal(18,3)',required:true,version:6,status:'active'},
    {id:'map-03',flowId:'flw-002',sourceField:'tax_number',targetField:'vat',transform:'digitsOnly · validateTR',required:true,version:4,status:'active'},
    {id:'map-04',flowId:'flw-003',sourceField:'envelope_status',targetField:'GIBDURUM',transform:'statusDictionary.v3',required:true,version:9,status:'active'},
    {id:'map-05',flowId:'flw-005',sourceField:'analytic_account_id',targetField:'MASRAFMERKEZI',transform:'costCenterMap.v2',required:false,version:2,status:'draft'}
  ],
  audit:[
    {id:'aud-01',at:stamp(0,'09:45:12'),actor:'Sistem',action:'Fark kaydı oluşturuldu',resource:'REC-1048',detail:'Stok miktarı farkı tolerans eşiğini aştı.',level:'warning'},
    {id:'aud-02',at:stamp(0,'09:42:38'),actor:'WMS Worker',action:'Akış tamamlandı',resource:'FLW-001',detail:'18.462 kayıt işlendi; 12 kayıt mutabakata ayrıldı.',level:'success'},
    {id:'aud-03',at:stamp(0,'09:39:04'),actor:'GİB Gateway',action:'Yeniden deneme planlandı',resource:'ERR-801',detail:'Üstel bekleme: 120 saniye.',level:'warning'},
    {id:'aud-04',at:stamp(0,'09:05:20'),actor:'Demo Kullanıcı 4',action:'Eşleme sürümü yayımlandı',resource:'MAP-03',detail:'Vergi numarası doğrulama kuralı v4 etkinleştirildi.',level:'info'},
    {id:'aud-05',at:stamp(0,'08:31:47'),actor:'Odoo Worker',action:'Kayıt karantinaya alındı',resource:'MO-260814-031',detail:'Maliyet merkezi eşleşmesi bulunamadı.',level:'warning'},
    {id:'aud-06',at:stamp(0,'08:00:09'),actor:'Credential Agent',action:'Kimlik bilgisi yenilendi',resource:'FLW-002',detail:'Anahtar yenilendi; başarısız kayıt oluşmadı.',level:'success'}
  ]
}
