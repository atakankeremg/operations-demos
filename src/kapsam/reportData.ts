import { atMonth } from './scenarioDate'
export interface MonthlyProgressPoint {
  month: string
  planned: number
  actual: number
  earnedValue: number
  actualCost: number
}

export interface CostPackage {
  projectId: string
  code: string
  name: string
  budget: number
  committed: number
  actual: number
  forecast: number
  physicalProgress: number
}

export const monthlyProgress: Record<string, MonthlyProgressPoint[]> = {
  'prj-marmara': [
    {month:atMonth('2026-02'),planned:3,actual:2,earnedValue:7_900_000,actualCost:9_400_000},
    {month:atMonth('2026-03'),planned:10,actual:8,earnedValue:38_800_000,actualCost:43_600_000},
    {month:atMonth('2026-04'),planned:21,actual:18,earnedValue:87_300_000,actualCost:96_200_000},
    {month:atMonth('2026-05'),planned:34,actual:31,earnedValue:150_350_000,actualCost:164_800_000},
    {month:atMonth('2026-06'),planned:46,actual:43,earnedValue:208_550_000,actualCost:226_100_000},
    {month:atMonth('2026-07'),planned:57,actual:54,earnedValue:261_900_000,actualCost:286_400_000},
    {month:atMonth('2026-08'),planned:65,actual:61,earnedValue:295_850_000,actualCost:329_800_000}
  ],
  'prj-baskent': [
    {month:atMonth('2026-05'),planned:2,actual:1,earnedValue:12_450_000,actualCost:10_900_000},
    {month:atMonth('2026-06'),planned:8,actual:7,earnedValue:87_150_000,actualCost:79_300_000},
    {month:atMonth('2026-07'),planned:17,actual:16,earnedValue:199_200_000,actualCost:182_600_000},
    {month:atMonth('2026-08'),planned:25,actual:24,earnedValue:298_800_000,actualCost:236_550_000}
  ],
  'prj-ege': [
    {month:atMonth('2026-03'),planned:4,actual:2,earnedValue:14_400_000,actualCost:19_800_000},
    {month:atMonth('2026-04'),planned:12,actual:9,earnedValue:64_800_000,actualCost:78_100_000},
    {month:atMonth('2026-05'),planned:21,actual:17,earnedValue:122_400_000,actualCost:146_700_000},
    {month:atMonth('2026-06'),planned:31,actual:26,earnedValue:187_200_000,actualCost:216_500_000},
    {month:atMonth('2026-07'),planned:40,actual:34,earnedValue:244_800_000,actualCost:284_600_000},
    {month:atMonth('2026-08'),planned:47,actual:38,earnedValue:273_600_000,actualCost:324_000_000}
  ]
}

export const costPackages: CostPackage[] = [
  {projectId:'prj-marmara',code:'01',name:'Betonarme İşleri',budget:126_500_000,committed:121_800_000,actual:91_400_000,forecast:132_800_000,physicalProgress:72},
  {projectId:'prj-marmara',code:'02',name:'Çelik Konstrüksiyon',budget:104_000_000,committed:108_600_000,actual:74_300_000,forecast:112_500_000,physicalProgress:63},
  {projectId:'prj-marmara',code:'03',name:'Mekanik Sistemler',budget:83_500_000,committed:79_200_000,actual:48_600_000,forecast:84_100_000,physicalProgress:54},
  {projectId:'prj-marmara',code:'04',name:'Elektrik ve Otomasyon',budget:74_000_000,committed:69_400_000,actual:41_200_000,forecast:72_900_000,physicalProgress:49},
  {projectId:'prj-marmara',code:'05',name:'Mimari ve Çevre İşleri',budget:97_000_000,committed:65_300_000,actual:29_600_000,forecast:93_700_000,physicalProgress:38},
  {projectId:'prj-baskent',code:'01',name:'Kaba Yapı',budget:372_000_000,committed:348_500_000,actual:121_400_000,forecast:366_800_000,physicalProgress:34},
  {projectId:'prj-baskent',code:'02',name:'Cephe Sistemleri',budget:196_000_000,committed:184_200_000,actual:42_800_000,forecast:202_400_000,physicalProgress:21},
  {projectId:'prj-baskent',code:'03',name:'MEP İşleri',budget:286_000_000,committed:237_700_000,actual:39_300_000,forecast:279_500_000,physicalProgress:15},
  {projectId:'prj-baskent',code:'04',name:'İnce İşler',budget:244_000_000,committed:146_800_000,actual:22_700_000,forecast:238_900_000,physicalProgress:11},
  {projectId:'prj-baskent',code:'05',name:'Peyzaj ve Altyapı',budget:147_000_000,committed:91_400_000,actual:10_350_000,forecast:143_600_000,physicalProgress:8},
  {projectId:'prj-ege',code:'01',name:'Zemin İyileştirme',budget:118_000_000,committed:124_600_000,actual:96_300_000,forecast:132_400_000,physicalProgress:55},
  {projectId:'prj-ege',code:'02',name:'Prefabrik Yapı',budget:226_000_000,committed:231_800_000,actual:112_700_000,forecast:241_500_000,physicalProgress:42},
  {projectId:'prj-ege',code:'03',name:'Saha Altyapısı',budget:104_000_000,committed:97_400_000,actual:52_100_000,forecast:108_900_000,physicalProgress:39},
  {projectId:'prj-ege',code:'04',name:'Mekanik ve Yangın',budget:132_000_000,committed:109_200_000,actual:37_600_000,forecast:128_700_000,physicalProgress:27},
  {projectId:'prj-ege',code:'05',name:'Elektrik ve Otomasyon',budget:86_000_000,committed:61_500_000,actual:25_300_000,forecast:83_900_000,physicalProgress:24},
  {projectId:'prj-ege',code:'06',name:'İdari Bina ve Çevre',budget:54_000_000,committed:32_400_000,actual:0,forecast:51_800_000,physicalProgress:6}
]
