import React from 'react'
import { Tag } from '@carbon/react'
import { Add, ArrowRight, Chemistry, Meter, Temperature } from '@carbon/react/icons'
import type { CalibrationJob, Locale, MihenkState } from './types'

type DashboardView = 'equipment' | 'plan' | 'standards' | 'impacts'

interface MedicalDashboardProps {
  state: MihenkState
  locale: Locale
  onCreateJob: () => void
  onAddEquipment: () => void
  onOpenJob: (jobId: string) => void
  onNavigate: (view: DashboardView) => void
}

/* Veri seti her açılışta bugüne kaydırılıyor (data.ts); referans gün de
   gerçek bugün olmalı, yoksa termin ve gecikme etiketleri kayar. */
const today = new Date()
const day = 86_400_000
const localDate = (value:string, locale:Locale, withTime=false) => new Intl.DateTimeFormat(locale === 'TR' ? 'tr-TR' : 'en-GB', withTime ? {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'} : {day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value))
const differenceInDays = (value:string) => {
  const target = new Date(value)
  const targetDay = Date.UTC(target.getFullYear(),target.getMonth(),target.getDate())
  const currentDay = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())
  return Math.round((targetDay-currentDay)/day)
}

const englishBusinessTerms:Record<string,string> = {
  'Dijital basınç kalibratörü':'Digital Pressure Calibrator',
  'Referans sıcaklık probu':'Reference Temperature Probe',
  'Dijital multimetre':'Digital Multimeter',
  'Analitik terazi':'Analytical Balance',
  'İnfüzyon pompası analizörü':'Infusion Pump Analyzer',
  'Kumpas':'Digital Caliper',
  'Steril Dolum Hattı':'Sterile Filling Line',
  'Mikrobiyoloji Laboratuvarı':'Microbiology Laboratory',
  'Biyomedikal Bakım':'Biomedical Maintenance',
  'Formülasyon Laboratuvarı':'Formulation Laboratory',
  'Medikal Cihaz Laboratuvarı':'Medical Device Laboratory',
  'Giriş Kalite Kontrol':'Incoming Quality Control',
  'İstanbul Üretim Tesisi':'Istanbul Manufacturing Site',
  'Ankara Analiz Merkezi':'Ankara Testing Center',
  'İzmir Ar-Ge Merkezi':'Izmir R&D Center',
  'Pnömatik basınç standardı':'Pneumatic pressure standard',
  'Pt100 referans termometre':'Pt100 reference thermometer',
  'E1 sınıfı kütle seti':'E1 class mass set',
  '0 sınıfı mastar blok seti':'Grade 0 gauge block set',
  'Basınç göstergeleri karşılaştırmalı kalibrasyon':'Comparative calibration of pressure gauges',
  'DC gerilim ölçüm cihazı kalibrasyonu':'DC voltage measuring instrument calibration',
  'Elektronik terazi performans doğrulaması':'Electronic balance performance verification',
  'İnfüzyon pompası analizörü akış doğrulaması':'Infusion pump analyzer flow verification',
  'Direnç termometresi karşılaştırmalı kalibrasyon':'Comparative calibration of resistance thermometer',
  'Kumpas boyutsal doğruluk doğrulaması':'Caliper dimensional accuracy verification',
  'Basınç':'Pressure','Sıcaklık':'Temperature','Elektrik':'Electrical','Kütle':'Mass','Akış':'Flow','Boyutsal':'Dimensional'
}
/** İş terimleri EN yüzeyinde İngilizce okunur; eşleşme yoksa kaynak değer kalır. */
export const businessTerm = (value:string|undefined, locale:Locale) => locale === 'EN' ? englishBusinessTerms[value || ''] || value : value
/** Yerel sayı biçimi: TR virgül, EN nokta; rakamlar tablo eşit genişlikte. */
export const num = (value:number, locale:Locale, digits=1) => new Intl.NumberFormat(locale === 'TR' ? 'tr-TR' : 'en-US', { minimumFractionDigits:digits, maximumFractionDigits:digits }).format(value)
/** Yüzde: TR "%77", EN "77%" */
export const pct = (value:number, locale:Locale, digits=0) => locale === 'TR' ? `%${num(value,locale,digits)}` : `${num(value,locale,digits)}%`

const text = {
  TR: {
    eyebrow:'GxP ÖLÇÜM GÜVENCESİ · CANLI OPERASYON', title:'Laboratuvar operasyon özeti', subtitle:'Cihaz uygunluğu, metrolojik izlenebilirlik ve üretim etkisini tek karar ekranından yönetin.',
    newJob:'Yeni iş emri', addEquipment:'Cihaz kaydı', confidence:'Ölçüm güveni', confidenceNote:'Kontrollü cihaz ve referans kapsamı', traceability:'İzlenebilirlik', traceabilityNote:'Aktif işlerde geçerli referans zinciri', dueRisk:'Termin riski', dueRiskNote:'Bugün kapanması gereken iş', quarantine:'Üretim blokajı', quarantineNote:'Karantinadaki kritik cihaz',
    labStatus:'Laboratuvar durumu', stable:'Kontrollü', environment:'Çevre stabil', temperature:'Sıcaklık', humidity:'Bağıl nem', capacity:'Günlük kapasite', capacityNote:'17,0 / 22 teknisyen saati',
    workflow:'Canlı kalibrasyon akışı', workflowNote:'Öncelik, teknik aşama ve üretim etkisine göre sıralı', openJobs:'açık kayıt', workOrder:'İş emri', equipment:'Cihaz / kullanım alanı', stage:'Teknik aşama', due:'Termin / sorumlu', open:'Kaydı aç',
    waiting:'Kabul', conditioning:'Şartlandırma', measurement:'Ölçüm', review:'Teknik inceleme', approved:'Onaylandı', normal:'Normal', high:'Yüksek', critical:'Kritik',
    forecast:'30 günlük termin görünümü', forecastNote:'Kritik cihazların kalibrasyon yükü', overdue:'Gecikmiş', sevenDays:'0–7 gün', thirtyDays:'8–30 gün', later:'30+ gün',
    production:'Üretim güvence durumu', productionNote:'Kullanım serbestisi ve geriye dönük etki', released:'Kullanıma açık', blocked:'Blokeli', impact:'Etki incelemesi', lots:'lot incelendi', inspect:'Değerlendirmeyi aç',
    workload:'Teknisyen iş yükü', workloadNote:'Aktif iş emri dağılımı', job:'iş', standards:'Referans geçerliliği', standardsNote:'Sertifika süresi yaklaşan referans', viewPlan:'Planı aç', viewStandards:'Referansları aç',
    dueNow:'Termin bugün', dueTomorrow:'1 gün kaldı', daysLeft:'gün kaldı', overdueBy:'gün gecikmiş', noOpen:'Açık kalibrasyon işi bulunmuyor.'
  },
  EN: {
    eyebrow:'GxP MEASUREMENT ASSURANCE · LIVE OPERATIONS', title:'Laboratory Operations Overview', subtitle:'Manage equipment release, metrological traceability and production impact from one decision workspace.',
    newJob:'New Work Order', addEquipment:'Register Equipment', confidence:'Measurement Confidence', confidenceNote:'Controlled equipment and standard coverage', traceability:'Traceability', traceabilityNote:'Valid reference chain across active work', dueRisk:'Due-date Risk', dueRiskNote:'Work orders requiring closure today', quarantine:'Production Hold', quarantineNote:'Critical equipment under quarantine',
    labStatus:'Laboratory Status', stable:'Controlled', environment:'Environment stable', temperature:'Temperature', humidity:'Humidity', capacity:'Daily Capacity', capacityNote:'17.0 / 22 technician hours',
    workflow:'Live Calibration Workflow', workflowNote:'Prioritized by technical stage and production impact', openJobs:'open records', workOrder:'Work Order', equipment:'Equipment / Use Area', stage:'Technical Stage', due:'Due / Owner', open:'Open Record',
    waiting:'Intake', conditioning:'Conditioning', measurement:'Measurement', review:'Technical Review', approved:'Approved', normal:'Normal', high:'High', critical:'Critical',
    forecast:'30-day Due-date Outlook', forecastNote:'Calibration load for critical equipment', overdue:'Overdue', sevenDays:'0–7 days', thirtyDays:'8–30 days', later:'30+ days',
    production:'Production Assurance', productionNote:'Equipment release and retrospective impact', released:'Released for Use', blocked:'Blocked', impact:'Impact Assessment', lots:'lots reviewed', inspect:'Open Assessment',
    workload:'Technician Workload', workloadNote:'Active work-order allocation', job:'jobs', standards:'Reference Validity', standardsNote:'Standard certificates approaching expiry', viewPlan:'Open Plan', viewStandards:'Open Standards',
    dueNow:'Due today', dueTomorrow:'1 day remaining', daysLeft:'days remaining', overdueBy:'days overdue', noOpen:'No open calibration work orders.'
  }
} as const

function stageLabel(status:CalibrationJob['status'], locale:Locale) {
  return text[locale][status]
}

export function MedicalDashboard({ state, locale, onCreateJob, onAddEquipment, onOpenJob, onNavigate }:MedicalDashboardProps) {
  const t = text[locale]
  const queue = state.jobs.filter(job => job.status !== 'approved').sort((a,b) => a.dueAt.localeCompare(b.dueAt))
  const available = state.equipment.filter(item => item.status === 'active' || item.status === 'due').length
  const technicalJobs = queue.filter(job => job.status === 'measurement' || job.status === 'review')
  const traceable = technicalJobs.filter(job => job.referenceStandardIds.some(id => state.standards.some(standard => standard.id === id && standard.status !== 'expired'))).length
  const traceability = technicalJobs.length ? Math.round(traceable / technicalJobs.length * 100) : 100
  const confidence = Math.round(((available / Math.max(state.equipment.length,1)) * .65 + (traceability / 100) * .35) * 100)
  const dueToday = queue.filter(job => differenceInDays(job.dueAt) <= 0).length
  const quarantined = state.equipment.filter(item => item.status === 'quarantine')
  const temps = queue.map(job => job.environment.temperature)
  const humidity = queue.map(job => job.environment.humidity)
  const avgTemp = temps.length ? temps.reduce((sum,value)=>sum+value,0)/temps.length : 20
  const avgHumidity = humidity.length ? humidity.reduce((sum,value)=>sum+value,0)/humidity.length : 45
  const dueBands = [
    {label:t.overdue, value:state.equipment.filter(item => differenceInDays(item.nextCalibration) < 0).length, tone:'risk'},
    {label:t.sevenDays, value:state.equipment.filter(item => differenceInDays(item.nextCalibration) >= 0 && differenceInDays(item.nextCalibration) <= 7).length, tone:'attention'},
    {label:t.thirtyDays, value:state.equipment.filter(item => differenceInDays(item.nextCalibration) > 7 && differenceInDays(item.nextCalibration) <= 30).length, tone:'medical'},
    {label:t.later, value:state.equipment.filter(item => differenceInDays(item.nextCalibration) > 30).length, tone:'calm'}
  ]
  const maxBand = Math.max(...dueBands.map(item => item.value),1)
  const technicians = Array.from(new Set(queue.map(job => job.technician))).map(name => ({name,count:queue.filter(job => job.technician===name).length})).sort((a,b)=>b.count-a.count)
  const openImpact = state.impacts.find(item => item.status !== 'closed')
  const expiringStandards = state.standards.filter(item => item.status === 'expiring' || item.status === 'expired').length
  const releasePercentage = Math.round(available / Math.max(state.equipment.length,1) * 100)

  const dueCopy = (job:CalibrationJob) => {
    const days = differenceInDays(job.dueAt)
    if (days < 0) return `${Math.abs(days)} ${t.overdueBy}`
    if (days === 0) return t.dueNow
    if (days === 1) return t.dueTomorrow
    return `${days} ${t.daysLeft}`
  }

  return <div className="mh-med-dashboard">
    <section className="mh-med-command">
      <div className="mh-med-command-copy">
        <span>{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
        <div className="mh-med-actions">
          <button type="button" className="primary" onClick={onCreateJob}><Add size={18}/><span><b>{t.newJob}</b><small>{locale==='TR'?'Kalibrasyon kaydı oluştur':'Create a calibration record'}</small></span><ArrowRight size={16}/></button>
          <button type="button" onClick={onAddEquipment}><Meter size={18}/><span><b>{t.addEquipment}</b><small>{locale==='TR'?'Sicile yeni cihaz tanımla':'Register new equipment'}</small></span><ArrowRight size={16}/></button>
        </div>
      </div>
      <div className="mh-med-control-panel">
        <header><span className="mh-med-pulse" />{t.labStatus}<Tag type="green">{t.stable}</Tag></header>
        <div className="mh-med-confidence">
          <div className="mh-med-ring" style={{'--value':`${confidence * 3.6}deg`} as React.CSSProperties}><b>{confidence}<small>%</small></b></div>
          <div><span>{t.confidence}</span><strong>{available} / {state.equipment.length} {locale==='TR'?'cihaz kontrollü':'equipment controlled'}</strong><small>{t.confidenceNote}</small></div>
        </div>
        <footer><span><Temperature size={18}/><small>{t.temperature}</small><b>{num(avgTemp,locale)} °C</b></span><span><Chemistry size={18}/><small>{t.humidity}</small><b>{pct(avgHumidity,locale,1)}</b></span><span><Meter size={18}/><small>{t.capacity}</small><b>{pct(77,locale)}</b></span></footer>
      </div>
    </section>

    <section className="mh-med-kpis">
      <article>
        <header><span className="mh-med-kpi-icon medical">01</span><small>{t.confidence}</small><em className="positive">↑ {num(4.2,locale)} {locale==='TR'?'puan':'pts'}</em></header>
        <div className="mh-med-kpi-value"><b>{confidence}<i>%</i></b><span className="mh-med-kpi-spark" aria-hidden="true">{[34,46,43,58,64,72,89].map((value,index)=><i key={index} style={{height:`${value}%`}} />)}</span></div>
        <div className="mh-med-kpi-meta"><p>{t.confidenceNote}</p><strong>{locale==='TR'?'Hedef ≥ %95':'Target ≥ 95%'}</strong></div>
      </article>
      <article>
        <header><span className="mh-med-kpi-icon calm">02</span><small>{t.traceability}</small><em className="positive">{traceable}/{technicalJobs.length} {locale==='TR'?'zincir geçerli':'chains valid'}</em></header>
        <div className="mh-med-kpi-value"><b>{traceability}<i>%</i></b><span className="mh-med-kpi-spark calm" aria-hidden="true">{[76,82,80,88,92,96,100].map((value,index)=><i key={index} style={{height:`${value}%`}} />)}</span></div>
        <div className="mh-med-kpi-meta"><p>{t.traceabilityNote}</p><strong>{locale==='TR'?'Hedef %100':'Target 100%'}</strong></div>
      </article>
      <article className={dueToday ? 'attention':''}>
        <header><span className="mh-med-kpi-icon attention">03</span><small>{t.dueRisk}</small><em>{dueToday}/{queue.length} {locale==='TR'?'açık iş':'open jobs'}</em></header>
        <div className="mh-med-kpi-value"><b>{dueToday}<i>{locale==='TR'?' iş':' jobs'}</i></b><span className="mh-med-kpi-spark attention" aria-hidden="true">{[22,30,18,36,42,31,28].map((value,index)=><i key={index} style={{height:`${value}%`}} />)}</span></div>
        <div className="mh-med-kpi-meta"><p>{t.dueRiskNote}</p><strong>{locale==='TR'?'Hedef 0 gecikme':'Target 0 overdue'}</strong></div>
      </article>
      <article className={quarantined.length ? 'risk':''}>
        <header><span className="mh-med-kpi-icon risk">04</span><small>{t.quarantine}</small><em>{pct(Math.round(quarantined.length/Math.max(state.equipment.length,1)*100),locale)} {locale==='TR'?'envanter':'inventory'}</em></header>
        <div className="mh-med-kpi-value"><b>{quarantined.length}<i>{locale==='TR'?' cihaz':' assets'}</i></b><span className="mh-med-kpi-spark risk" aria-hidden="true">{[12,12,24,20,18,14,17].map((value,index)=><i key={index} style={{height:`${Math.max(value*3,8)}%`}} />)}</span></div>
        <div className="mh-med-kpi-meta"><p>{t.quarantineNote}</p><strong>{locale==='TR'?'1 kritik blokaj':'1 critical hold'}</strong></div>
      </article>
    </section>

    <div className="mh-med-overview-grid">
      <section className="mh-med-queue">
        <header><div><span>LIVE CALIBRATION CONTROL</span><h2>{t.workflow}</h2><p>{t.workflowNote}</p></div><b>{queue.length} {t.openJobs}</b></header>
        <div className="mh-med-queue-head"><span>{t.workOrder}</span><span>{t.equipment}</span><span>{t.stage}</span><span>{t.due}</span><span /></div>
        {queue.length ? queue.map(job => {
          const equipment = state.equipment.find(item => item.id === job.equipmentId)
          const days = differenceInDays(job.dueAt)
          return <article key={job.id} className={days <= 0 ? 'due-risk':''}>
            <div className="mh-med-order"><span className={`mh-med-priority ${job.priority}`}>{t[job.priority]}</span><b>{job.workOrderNo}</b><small>{job.procedureRevision}</small></div>
            <div><b>{businessTerm(equipment?.name,locale)}</b><small>{equipment?.assetNo} · {businessTerm(equipment?.department,locale)}</small><em>{businessTerm(equipment?.facility,locale)}</em></div>
            <div className="mh-med-stage"><span className={`stage-dot ${job.status}`} /><b>{stageLabel(job.status,locale)}</b><small>{job.measurements.length} {locale==='TR'?'ölçüm noktası':'measurement points'}</small></div>
            <div className="mh-med-due"><b>{localDate(job.dueAt,locale,true)}</b><small>{job.technician}</small><em>{dueCopy(job)}</em></div>
            <button className="mh-med-row-button" type="button" onClick={()=>onOpenJob(job.id)}><span>{t.open}</span><ArrowRight size={16}/></button>
          </article>
        }) : <p className="mh-med-empty">{t.noOpen}</p>}
      </section>

      <aside className="mh-med-side-stack">
        <section className="mh-med-forecast">
          <header><div><span>CALIBRATION HORIZON</span><h2>{t.forecast}</h2><p>{t.forecastNote}</p></div><button onClick={()=>onNavigate('plan')}>{t.viewPlan} <ArrowRight size={16}/></button></header>
          <div className="mh-med-bars">{dueBands.map(item=><article key={item.label}><span>{item.label}</span><div><i className={item.tone} style={{width:`${Math.max(item.value/maxBand*100,item.value?10:0)}%`}} /></div><b>{item.value}</b></article>)}</div>
          <div className="mh-med-forecast-footer"><button onClick={()=>onNavigate('standards')}><small>{t.standards}</small><b>{expiringStandards} {locale==='TR'?'yaklaşan sertifika':'expiring certificate'}</b></button><div><small>{t.workload}</small><b>{technicians[0]?.name || '—'} · {technicians[0]?.count || 0} {t.job}</b></div></div>
        </section>
        <section className="mh-med-production">
          <header><div><span>QUALITY RELEASE</span><h2>{t.production}</h2><p>{t.productionNote}</p></div></header>
          <div className="mh-med-release-visual">
            <div className="mh-med-release-donut"><div className="mh-med-release-ring" style={{'--released':`${releasePercentage*3.6}deg`} as React.CSSProperties}><span><b>{releasePercentage}<i>%</i></b></span></div><small>{locale==='TR'?'Kullanıma hazır':'Release ready'}</small></div>
            <div className="mh-med-release-summary"><span><small>{t.released}</small><b>{available}<i> / {state.equipment.length}</i></b><em>{locale==='TR'?'Üretimde kullanılabilir':'Available for production'}</em></span><span><small>{t.blocked}</small><b>{quarantined.length}<i>{locale==='TR'?' cihaz':' assets'}</i></b><em>{locale==='TR'?'Kalite kararı bekliyor':'Awaiting quality decision'}</em></span></div>
          </div>
          <div className="mh-med-release-scale"><i style={{width:`${releasePercentage}%`}}/><span>{locale==='TR'?'Kontrollü cihaz kapsamı':'Controlled equipment coverage'}</span><b>{pct(releasePercentage,locale)}</b></div>
          {openImpact && <button className="mh-med-impact-action" onClick={()=>onNavigate('impacts')}><span><small>{t.impact}</small><b>{openImpact.reviewedLots || 0} / {openImpact.affectedLots} {t.lots}</b></span><ArrowRight size={18}/></button>}
        </section>
      </aside>
    </div>
  </div>
}

/** Veri metinlerindeki ondalık virgül EN yüzeyinde noktaya çevrilir ("0,001 bar" → "0.001 bar"). */
export const dec = (value:string|undefined, locale:Locale) => locale === 'EN' ? (value || '').replace(/(\d),(\d)/g, '$1.$2') : (value || '')
