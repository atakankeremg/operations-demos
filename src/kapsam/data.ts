import type { Project, ProjectMember } from './types'
import { at } from './scenarioDate'

export const sampleUsers: ProjectMember[] = [
  { id: 'usr-01', name: 'Demo Kullanıcı 1', title: 'Portföy Yöneticisi', role: 'Tüm projeler · Yönetim ve onay', initials: 'D1' },
  { id: 'usr-02', name: 'Demo Kullanıcı 2', title: 'Proje Müdürü', role: 'Atanan projeler · Operasyon yönetimi', initials: 'D2' },
  { id: 'usr-03', name: 'Demo Kullanıcı 5', title: 'Satın Alma Uzmanı', role: 'Atanan projeler · Talep, teklif ve sipariş', initials: 'D5' }
]

export const seedProjects: Project[] = [
  {
    id: 'prj-marmara', code: 'KPS-2601', name: 'Demo Üretim Kampüsü', type: 'Endüstriyel tesis genişletme',
    city: 'Kocaeli', district: 'Gebze', coordinates: { x: 206, y: 104 }, plannedStart: '2026-02-02', plannedEnd: '2027-05-28',
    actualStart: '2026-02-09', budget: 485_000_000, currency: 'TRY', phase: 'Uygulama', health: 'Dikkat', physicalProgress: 61,
    costProgress: 68, manager: 'Demo Kullanıcı 2', contractor: 'Demo Yapı Ortaklığı A', subcontractors: ['Demo Mekanik', 'Demo Çelik Sistemleri', 'Demo Elektrik'],
    description: 'Mevcut üretim tesisine iki yeni hat, enerji merkezi ve 18.400 m² kapalı üretim alanı eklenmesi.',
    openRequests: 7, openOrders: 11, openRisks: 3, discoveries: 6, team: sampleUsers,
    documents: [
      { id: 'doc-01', name: 'Uygulama Projeleri Paket A', category: 'Teknik proje', revision: 'R04', updatedAt: '08.08.2026' },
      { id: 'doc-02', name: 'Betonarme Keşif Özeti', category: 'Keşif', revision: 'R02', updatedAt: '06.08.2026' },
      { id: 'doc-03', name: 'Haftalık Saha İlerleme Raporu', category: 'Saha raporu', revision: 'H27', updatedAt: '11.08.2026' }
    ]
  },
  {
    id: 'prj-baskent', code: 'KPS-2602', name: 'Demo Karma Yaşam Merkezi', type: 'Konut ve ticaret kompleksi',
    city: 'Ankara', district: 'Çankaya', coordinates: { x: 329, y: 150 }, plannedStart: '2026-05-18', plannedEnd: '2028-01-31',
    actualStart: '2026-05-25', budget: 1_245_000_000, currency: 'TRY', phase: 'Tedarik', health: 'Normal', physicalProgress: 24,
    costProgress: 19, manager: 'Demo Kullanıcı 1', contractor: 'Demo Proje Grubu', subcontractors: ['Demo Cephe', 'Demo Altyapı'],
    description: 'Dört konut bloğu, ofis birimi, perakende alanları ve ortak sosyal alanlardan oluşan karma kullanım yatırımı.',
    openRequests: 4, openOrders: 6, openRisks: 1, discoveries: 9, team: [sampleUsers[0], sampleUsers[2]],
    documents: [
      { id: 'doc-04', name: 'Mimari Avan Proje', category: 'Teknik proje', revision: 'R06', updatedAt: '09.08.2026' },
      { id: 'doc-05', name: 'Cephe Sistemleri Teknik Şartnamesi', category: 'Şartname', revision: 'R01', updatedAt: '03.08.2026' }
    ]
  },
  {
    id: 'prj-ege', code: 'KPS-2603', name: 'Demo Lojistik Merkezi', type: 'Lojistik merkezi ve depo',
    city: 'İzmir', district: 'Kemalpaşa', coordinates: { x: 142, y: 165 }, plannedStart: '2026-03-09', plannedEnd: '2027-03-19',
    actualStart: '2026-03-16', budget: 720_000_000, currency: 'TRY', phase: 'Mobilizasyon', health: 'Kritik', physicalProgress: 38,
    costProgress: 45, manager: 'Demo Kullanıcı 2', contractor: 'Demo Endüstriyel Yapı B', subcontractors: ['Demo Zemin', 'Demo Prefabrik', 'Rota Yangın Sistemleri'],
    description: '62.000 m² kapalı depo, cross-dock alanı, idari bina ve saha altyapısından oluşan bölgesel lojistik merkezi.',
    openRequests: 6, openOrders: 8, openRisks: 5, discoveries: 7, team: [sampleUsers[0], sampleUsers[1], sampleUsers[2]],
    documents: [
      { id: 'doc-06', name: 'Zemin İyileştirme Metrajı', category: 'Keşif', revision: 'R03', updatedAt: '10.08.2026' },
      { id: 'doc-07', name: 'Risk ve Karar Defteri', category: 'Yönetim', revision: 'R05', updatedAt: '11.08.2026' }
    ]
  },
  {
    id:'prj-bursa', code:'KPS-2604', name:'Demo Teknoloji Üretim Merkezi', type:'Endüstriyel tesis genişletme', city:'Bursa', district:'Nilüfer', coordinates:{x:188,y:139},
    plannedStart:at('2026-04-06'), plannedEnd:at('2027-08-27'), actualStart:at('2026-04-13'), budget:635_000_000, currency:'TRY', phase:'Uygulama', health:'Normal', physicalProgress:47, costProgress:44,
    manager:'Demo Kullanıcı 1', contractor:'Demo Endüstriyel Proje', subcontractors:['Rota Otomasyon','Demo Elektrik','Demo Kalıp Yapı'], description:'Yüksek hassasiyetli üretim hatları, temiz üretim alanları, test laboratuvarı ve merkezi yardımcı tesisler yatırımı.',
    openRequests:5, openOrders:9, openRisks:2, discoveries:5, team:[sampleUsers[0],sampleUsers[1]], documents:[{id:'doc-08',name:'Üretim Hattı Yerleşim Paketi',category:'Teknik proje',revision:'R03',updatedAt:'12.08.2026'},{id:'doc-09',name:'Otomasyon Arayüz Matrisi',category:'Şartname',revision:'R02',updatedAt:'09.08.2026'}]
  },
  {
    id:'prj-antalya', code:'KPS-2605', name:'Demo Sağlık Kampüsü', type:'Konut ve ticaret kompleksi', city:'Antalya', district:'Kepez', coordinates:{x:250,y:202},
    plannedStart:at('2026-01-19'), plannedEnd:at('2028-04-28'), actualStart:at('2026-01-26'), budget:1_780_000_000, currency:'TRY', phase:'Uygulama', health:'Dikkat', physicalProgress:34, costProgress:39,
    manager:'Demo Kullanıcı 2', contractor:'Demo Proje Ortaklığı B', subcontractors:['Demo Mekanik','Demo Cephe','Rota Yangın Sistemleri'], description:'Ana hastane bloğu, görüntüleme merkezi, teknik merkez ve 620 araçlık kapalı otoparktan oluşan sağlık yerleşkesi.',
    openRequests:12, openOrders:15, openRisks:4, discoveries:11, team:sampleUsers, documents:[{id:'doc-10',name:'Medikal Gaz Koordinasyon Projesi',category:'Teknik proje',revision:'R05',updatedAt:'11.08.2026'},{id:'doc-11',name:'Steril Alan Onay Matrisi',category:'Kalite',revision:'R01',updatedAt:'07.08.2026'}]
  },
  {
    id:'prj-adana', code:'KPS-2606', name:'Demo Gıda İşleme Tesisi', type:'Endüstriyel tesis genişletme', city:'Adana', district:'Sarıçam', coordinates:{x:357,y:190},
    plannedStart:at('2026-06-08'), plannedEnd:at('2027-06-25'), actualStart:at('2026-06-15'), budget:410_000_000, currency:'TRY', phase:'Mobilizasyon', health:'Normal', physicalProgress:18, costProgress:16,
    manager:'Demo Kullanıcı 1', contractor:'Demo Endüstri Yapı', subcontractors:['Hijyenik Proses Sistemleri','Demo Altyapı'], description:'Soğuk depolama, hijyenik proses hatları, paketleme salonu ve atık su ön arıtma ünitelerinden oluşan üretim tesisi.',
    openRequests:8, openOrders:4, openRisks:2, discoveries:4, team:[sampleUsers[0],sampleUsers[2]], documents:[{id:'doc-12',name:'Hijyenik Zonlama Planı',category:'Teknik proje',revision:'R02',updatedAt:'10.08.2026'}]
  },
  {
    id:'prj-samsun', code:'KPS-2607', name:'Demo Liman Depolama Terminali', type:'Lojistik merkezi ve depo', city:'Samsun', district:'Tekkeköy', coordinates:{x:360,y:91},
    plannedStart:at('2026-03-23'), plannedEnd:at('2027-02-26'), actualStart:at('2026-03-30'), budget:560_000_000, currency:'TRY', phase:'Uygulama', health:'Kritik', physicalProgress:52, costProgress:61,
    manager:'Demo Kullanıcı 2', contractor:'Demo Terminal Yapı', subcontractors:['Demo Prefabrik','Demo Zemin','Demo Elektrik'], description:'Dökme yük depoları, konveyör galerileri, demiryolu transfer hattı ve liman saha altyapısının kapasite artırımı.',
    openRequests:9, openOrders:13, openRisks:6, discoveries:8, team:sampleUsers, documents:[{id:'doc-13',name:'Konveyör Galerisi Montaj Planı',category:'Metot',revision:'R04',updatedAt:'12.08.2026'},{id:'doc-14',name:'Liman Operasyon Risk Defteri',category:'Yönetim',revision:'R06',updatedAt:'12.08.2026'}]
  },
  {
    id:'prj-gaziantep', code:'KPS-2608', name:'Demo Enerji Dönüşüm Tesisi', type:'Altyapı projesi', city:'Gaziantep', district:'Şehitkamil', coordinates:{x:416,y:180},
    plannedStart:at('2026-07-06'), plannedEnd:at('2027-11-30'), actualStart:at('2026-07-13'), budget:890_000_000, currency:'TRY', phase:'Tedarik', health:'Dikkat', physicalProgress:12, costProgress:9,
    manager:'Demo Kullanıcı 1', contractor:'Demo Enerji Sistemleri', subcontractors:['Demo Çelik Sistemleri','Demo Mekanik'], description:'Atık ısı geri kazanımı, buhar üretim ünitesi, enerji dağıtım merkezi ve proses borulama altyapısı yatırımı.',
    openRequests:14, openOrders:3, openRisks:4, discoveries:6, team:[sampleUsers[0],sampleUsers[1],sampleUsers[2]], documents:[{id:'doc-15',name:'Enerji Denge ve Ekipman Listesi',category:'Teknik proje',revision:'R03',updatedAt:'08.08.2026'}]
  }
]

export const phaseOptions = ['Planlama', 'Tedarik', 'Mobilizasyon', 'Uygulama', 'Kapanış', 'Tamamlandı']
export const healthOptions = ['Normal', 'Dikkat', 'Kritik', 'Askıda']
export const projectTypeOptions = ['Endüstriyel tesis genişletme', 'Konut ve ticaret kompleksi', 'Lojistik merkezi ve depo', 'Altyapı projesi', 'Renovasyon ve güçlendirme']
