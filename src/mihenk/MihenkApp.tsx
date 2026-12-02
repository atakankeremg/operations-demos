import React, { useEffect, useRef, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import {
  Button,
  InlineNotification,
  Modal,
  NumberInput,
  Tag,
  TextInput
} from '@carbon/react'
import { Add, ArrowLeft, ArrowRight, Checkmark, Chemistry, ChevronDown, Document, Edit, Renew, TrashCan } from '@carbon/react/icons'
import { shiftDate } from '../demo-kit/clock'
import { stagger } from '../demo-kit/motion'
import { Select } from '../demo-kit/ui'
import { loadState, resetState, saveState, today } from './store'
import { MedicalDashboard, businessTerm, dec, num, pct } from './MedicalDashboard'
import type { CalibrationJob, Certificate, Equipment, ImpactRecord, Locale, MeasurementPoint, MihenkState, ReferenceStandard } from './types'

type View = 'queue' | 'equipment' | 'plan' | 'standards' | 'impacts' | 'certificates' | 'workbench'

type MihenkOption = { value:string; label:string; disabled?:boolean }

/**
 * Açılır liste ortak demo kitinden gelir: klavye gezinmesi, harfle atlama ve
 * panelin kipin dışına taşması tek yerde çözülü. Görünüm
 * `.mh-select-field` altındaki değişkenlerden okunur.
 */
function MihenkSelect({ id, label, value, options, onChange }: { id:string; label:string; value:string; options:MihenkOption[]; onChange:(value:string)=>void }) {
  return <div className="mh-select-field">
    <label id={`${id}-label`}>{label}</label>
    <Select value={value} options={options} onChange={onChange} label={label} hideLabel placeholder={options[0]?.label} />
  </div>
}

const copy = {
  TR: {
    queue:'İş kuyruğu', equipment:'Cihaz sicili', plan:'Kalibrasyon planı', standards:'Referanslar', impacts:'Etki analizi', certificates:'Sertifikalar',
    portfolio:'Siteye dön', demo:'Yerel ürün demosu', reset:'Demo verisini sıfırla', addEquipment:'Cihaz ekle', newJob:'İş emri aç',
    title:'Laboratuvar kontrol masası', subtitle:'Kabulden teknik onaya kadar kalibrasyon işlerini, cihaz güvenilirliğini ve gecikme riskini yönetin.',
    activeJobs:'Aktif iş', dueToday:'Bugün terminli', review:'Teknik inceleme', quarantine:'Karantinada', capacity:'Günlük kapasite',
    shift:'Vardiya iş akışı', decision:'Karar bekleyen kayıtlar', noRecord:'Kayıt bulunamadı', open:'Çalışmayı aç', registry:'Ölçüm ekipmanı sicili',
    edit:'Düzenle', delete:'Sil', cancel:'Vazgeç', save:'Kaydet', status:'Durum', owner:'Sorumlu', nextDate:'Sonraki kalibrasyon', criticality:'Kritiklik',
    job:'İş emri', device:'Cihaz', received:'Kabul', due:'Termin', technician:'Teknisyen', priority:'Öncelik', procedure:'Prosedür', result:'Sonuç',
    workbench:'Kalibrasyon çalışma tezgâhı', environment:'Çevre koşulları', measurements:'Ölçüm noktaları', submitReview:'Teknik incelemeye gönder', approve:'Onayla ve sertifika oluştur', addPoint:'Ölçüm noktası ekle',
    nominal:'Nominal', reference:'Referans', reading:'Okunan', deviation:'Sapma', uncertainty:'Belirsizlik', decisionLabel:'Karar', notes:'Teknik not',
    standardsTitle:'Metrolojik izlenebilirlik', impactsTitle:'Tolerans dışı etki kayıtları', certificatesTitle:'Yayımlanan sertifikalar', planTitle:'12 haftalık kalibrasyon planı'
  },
  EN: {
    queue:'Work Queue', equipment:'Equipment Registry', plan:'Calibration Plan', standards:'Standards', impacts:'Impact Assessment', certificates:'Certificates',
    portfolio:'Back to Site', demo:'Local Product Demo', reset:'Reset Demo Data', addEquipment:'Add Equipment', newJob:'Create Work Order',
    title:'Laboratory Control Desk', subtitle:'Manage calibration work, equipment confidence and due-date risk from intake through technical approval.',
    activeJobs:'Active Jobs', dueToday:'Due Today', review:'Technical Review', quarantine:'Quarantined', capacity:'Daily Capacity',
    shift:'Shift Workflow', decision:'Pending Decisions', noRecord:'No records found', open:'Open Workbench', registry:'Measurement Equipment Registry',
    edit:'Edit', delete:'Delete', cancel:'Cancel', save:'Save', status:'Status', owner:'Owner', nextDate:'Next Calibration', criticality:'Criticality',
    job:'Work Order', device:'Equipment', received:'Received', due:'Due', technician:'Technician', priority:'Priority', procedure:'Procedure', result:'Result',
    workbench:'Calibration Workbench', environment:'Environmental Conditions', measurements:'Measurement Points', submitReview:'Submit for Technical Review', approve:'Approve and Issue Certificate', addPoint:'Add Measurement Point',
    nominal:'Nominal', reference:'Reference', reading:'Indication', deviation:'Deviation', uncertainty:'Uncertainty', decisionLabel:'Decision', notes:'Technical Note',
    standardsTitle:'Metrological Traceability', impactsTitle:'Out-of-Tolerance Impact Records', certificatesTitle:'Issued Certificates', planTitle:'12-Week Calibration Plan'
  }
} as const

const statusText = {
  TR:{active:'Kullanımda',due:'Termin yaklaştı',quarantine:'Karantinada',inactive:'Kullanım dışı',waiting:'Kabul bekliyor',conditioning:'Şartlandırma',measurement:'Ölçümde',review:'Teknik inceleme',approved:'Onaylandı',normal:'Normal',medium:'Orta',high:'Yüksek',critical:'Kritik',pending:'Bekliyor',pass:'Uygun',conditional:'Şartlı uygun',fail:'Tolerans dışı',valid:'Geçerli',expiring:'Süre yaklaşıyor',expired:'Süresi doldu',open:'Açık',assessment:'Değerlendirmede',closed:'Kapalı'},
  EN:{active:'In Service',due:'Due Soon',quarantine:'Quarantined',inactive:'Inactive',waiting:'Awaiting Intake',conditioning:'Conditioning',measurement:'In Measurement',review:'Technical Review',approved:'Approved',normal:'Normal',medium:'Medium',high:'High',critical:'Critical',pending:'Pending',pass:'Pass',conditional:'Conditional Pass',fail:'Out of Tolerance',valid:'Valid',expiring:'Expiring',expired:'Expired',open:'Open',assessment:'Under Assessment',closed:'Closed'}
} as const

const date = (value:string, locale:Locale, withTime=false) => new Intl.DateTimeFormat(locale === 'TR' ? 'tr-TR' : 'en-GB', withTime ? {day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'} : {day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value))
const id = (prefix:string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`
const equipmentFor = (state:MihenkState, job:CalibrationJob) => state.equipment.find(item => item.id === job.equipmentId)
const deviation = (point:MeasurementPoint) => point.reading - point.reference
const pointPasses = (point:MeasurementPoint, tolerance:number) => Math.abs(deviation(point)) + point.uncertainty <= tolerance

function StatusTag({ value, locale }:{ value:string; locale:Locale }) {
  const kind = ['fail','critical','quarantine','expired'].includes(value) ? 'red' : ['due','review','high','expiring','assessment'].includes(value) ? 'warm-gray' : ['pass','active','approved','valid','closed'].includes(value) ? 'green' : 'cool-gray'
  return <Tag type={kind as never}>{(statusText[locale] as Record<string,string>)[value] || value}</Tag>
}

export function MihenkApp({ initialPath='queue' }:{ initialPath?:string }) {
  const firstParts = initialPath.split('/').filter(Boolean)
  const [state,setState] = useState<MihenkState>(() => loadState())
  const [locale,setLocale] = usePref<Locale>('mihenk.locale', 'TR')
  const [view,setView] = useState<View>(firstParts[0] === 'workbench' ? 'workbench' : (['queue','equipment','plan','standards','impacts','certificates'].includes(firstParts[0]) ? firstParts[0] : 'queue') as View)
  const [activeJobId,setActiveJobId] = useState(firstParts[0] === 'workbench' ? firstParts[1] : state.jobs[0]?.id)
  const [equipmentModal,setEquipmentModal] = useState(false)
  const [editingEquipment,setEditingEquipment] = useState<Equipment | null>(null)
  const [equipmentDraft,setEquipmentDraft] = useState<Partial<Equipment>>({})
  const [jobModal,setJobModal] = useState(false)
  const [jobDraft,setJobDraft] = useState<Partial<CalibrationJob>>({})
  const [selectedCertificate,setSelectedCertificate] = useState<Certificate | null>(null)
  const [impactModal,setImpactModal] = useState(false)
  const [impactDraft,setImpactDraft] = useState<ImpactRecord | null>(null)
  const [standardModal,setStandardModal] = useState(false)
  const [editingStandard,setEditingStandard] = useState<ReferenceStandard | null>(null)
  const [standardDraft,setStandardDraft] = useState<Partial<ReferenceStandard>>({})
  const [notice,setNotice] = useState<string>('')
  const c = copy[locale]
  const numberLocale = locale === 'TR' ? 'tr' : 'en'

  useEffect(()=>{
    if (!equipmentModal && !jobModal && !impactModal && !standardModal && !selectedCertificate) return
    const frame = requestAnimationFrame(()=>{
      const visibleModal = Array.from(document.querySelectorAll<HTMLElement>('.cds--modal-container')).find(element=>getComputedStyle(element).visibility==='visible')
      visibleModal?.querySelector<HTMLElement>('.cds--modal-content')?.scrollTo({top:0,left:0,behavior:'instant'})
    })
    return ()=>cancelAnimationFrame(frame)
  },[equipmentModal,jobModal,impactModal,standardModal,selectedCertificate])

  const commit = (next:MihenkState, message?:string) => { setState(next); saveState(next); if (message) setNotice(message) }
  const navigate = (next:View, suffix='') => {
    setView(next)
    history.pushState({},'',`#/demo/mihenk/${next}${suffix ? `/${suffix}` : ''}`)
  }
  const openWorkbench = (jobId:string) => { setActiveJobId(jobId); navigate('workbench',jobId) }
  const openEquipmentForm = (equipment?:Equipment) => {
    setEditingEquipment(equipment || null)
    setEquipmentDraft(equipment ? {...equipment} : { criticality:'B', intervalMonths:12, status:'active', unit:'mm', tolerance:0.05, lastCalibration:today(), nextCalibration:shiftDate(today(),365) })
    setEquipmentModal(true)
  }
  const openJobForm = () => {
    setJobDraft({ equipmentId:state.equipment.find(item=>item.status!=='quarantine'&&item.status!=='inactive')?.id, priority:'normal', dueAt:`${shiftDate(today(),1)}T16:00`, procedure:'', procedureRevision:'', technician:'Demo Kullanıcı 10', reviewer:'Dr. Nihan Sarp', referenceStandardIds:[state.standards.find(item=>item.status==='valid')?.id||''].filter(Boolean), notes:'' })
    setJobModal(true)
  }
  const saveJob = () => {
    if (!jobDraft.equipmentId || !jobDraft.procedure?.trim() || !jobDraft.procedureRevision?.trim() || !jobDraft.dueAt || !jobDraft.technician || !jobDraft.reviewer) { setNotice(locale==='TR'?'İş emri için zorunlu kabul bilgilerini tamamlayın.':'Complete the required work-order intake fields.'); return }
    const record:CalibrationJob={ id:id('job'), workOrderNo:`KL-2608-${String(420+state.jobs.length+1).padStart(4,'0')}`, equipmentId:jobDraft.equipmentId, receivedAt:new Date().toISOString().slice(0,19), dueAt:jobDraft.dueAt, priority:jobDraft.priority||'normal', status:'waiting', procedure:jobDraft.procedure.trim(), procedureRevision:jobDraft.procedureRevision.trim(), technician:jobDraft.technician, reviewer:jobDraft.reviewer, referenceStandardIds:jobDraft.referenceStandardIds||[], environment:{temperature:20.2,humidity:46.0}, notes:jobDraft.notes?.trim()||'', measurements:[], result:'pending' }
    commit({...state,jobs:[record,...state.jobs]},locale==='TR'?'İş emri oluşturuldu ve laboratuvar kuyruğuna alındı.':'Work order created and added to the laboratory queue.')
    setJobModal(false); setActiveJobId(record.id); navigate('workbench',record.id)
  }
  const saveEquipment = () => {
    const required = ['assetNo','name','category','manufacturer','model','serialNo','facility','department','owner'] as const
    if (required.some(key => !String(equipmentDraft[key] || '').trim())) { setNotice(locale === 'TR' ? 'Zorunlu cihaz bilgilerini tamamlayın.' : 'Complete all required equipment fields.'); return }
    if (!equipmentDraft.lastCalibration || !equipmentDraft.nextCalibration || equipmentDraft.nextCalibration <= equipmentDraft.lastCalibration) { setNotice(locale==='TR'?'Sonraki kalibrasyon tarihi, son kalibrasyon tarihinden sonra olmalıdır.':'Next calibration date must be after the last calibration date.'); return }
    const record = {...equipmentDraft, id:editingEquipment?.id || id('eq')} as Equipment
    const next = {...state, equipment:editingEquipment ? state.equipment.map(item => item.id === record.id ? record : item) : [record,...state.equipment]}
    commit(next, locale === 'TR' ? 'Cihaz sicili güncellendi.' : 'Equipment registry updated.')
    setEquipmentModal(false)
  }
  const deleteEquipment = (equipment:Equipment) => {
    if (state.jobs.some(job => job.equipmentId === equipment.id)) { setNotice(locale === 'TR' ? 'Bağlı iş emri bulunan cihaz silinemez; kullanım dışı bırakın.' : 'Equipment with linked work orders cannot be deleted; mark it inactive instead.'); return }
    if (!confirm(locale === 'TR' ? `${equipment.assetNo} kaydı silinsin mi?` : `Delete ${equipment.assetNo}?`)) return
    commit({...state,equipment:state.equipment.filter(item => item.id !== equipment.id)})
  }
  const openStandardForm = (standard?:ReferenceStandard) => {
    setEditingStandard(standard||null)
    setStandardDraft(standard?{...standard}:{status:'valid',validUntil:'2027-08-14',assetNo:'',name:'',certificateNo:'',scope:''})
    setStandardModal(true)
  }
  const saveStandard = () => {
    if (!standardDraft.assetNo?.trim() || !standardDraft.name?.trim() || !standardDraft.certificateNo?.trim() || !standardDraft.validUntil || !standardDraft.scope?.trim()) { setNotice(locale==='TR'?'Referans standardın zorunlu teknik alanlarını tamamlayın.':'Complete the required technical fields for the reference standard.'); return }
    const days=(new Date(standardDraft.validUntil).getTime()-new Date(today()).getTime())/86400000
    const record={...standardDraft,id:editingStandard?.id||id('std'),status:days<0?'expired':days<=60?'expiring':'valid'} as ReferenceStandard
    commit({...state,standards:editingStandard?state.standards.map(item=>item.id===record.id?record:item):[record,...state.standards]},locale==='TR'?'Referans standardı ve sertifika geçerliliği kaydedildi.':'Reference standard and certificate validity saved.')
    setStandardModal(false)
  }
  const deleteStandard = (standard:ReferenceStandard) => {
    if (state.jobs.some(job=>job.referenceStandardIds.includes(standard.id))) { setNotice(locale==='TR'?'Kalibrasyon kayıt zincirinde kullanılan referans silinemez.':'A reference standard used in the calibration record chain cannot be deleted.'); return }
    if (!confirm(locale==='TR'?`${standard.assetNo} referansı silinsin mi?`:`Delete reference ${standard.assetNo}?`)) return
    commit({...state,standards:state.standards.filter(item=>item.id!==standard.id)},locale==='TR'?'Referans standardı silindi.':'Reference standard deleted.')
  }
  const openImpact = (impact:ImpactRecord) => { setImpactDraft({...impact}); setImpactModal(true) }
  const saveImpact = () => {
    if (!impactDraft || !impactDraft.owner.trim() || !impactDraft.disposition?.trim()) { setNotice(locale==='TR'?'Sorumlu ve değerlendirme kararı zorunludur.':'Owner and assessment disposition are required.'); return }
    if (impactDraft.status==='closed' && (impactDraft.reviewedLots||0)<impactDraft.affectedLots) { setNotice(locale==='TR'?'Tüm etkilenen lotlar incelenmeden değerlendirme kapatılamaz.':'The assessment cannot be closed before all affected lots are reviewed.'); return }
    commit({...state,impacts:state.impacts.map(item=>item.id===impactDraft.id?impactDraft:item)},locale==='TR'?'Etki değerlendirmesi ve ilerleme kaydedildi.':'Impact assessment and progress saved.')
    setImpactModal(false)
  }
  const safePdfText = (value:unknown) => String(value ?? '').slice(0,180).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/İ/g,'I').replace(/ş/g,'s').replace(/Ş/g,'S').replace(/ğ/g,'g').replace(/Ğ/g,'G').replace(/ç/g,'c').replace(/Ç/g,'C').replace(/ö/g,'o').replace(/Ö/g,'O').replace(/ü/g,'u').replace(/Ü/g,'U').replace(/[^\x20-\x7E]/g,' ')
  const downloadCertificate = async (certificate:Certificate) => {
    const job=state.jobs.find(item=>item.id===certificate.jobId); const eq=state.equipment.find(item=>item.id===certificate.equipmentId)
    if (!job || !eq) { setNotice(locale==='TR'?'Sertifikanın teknik kayıt zinciri bulunamadı.':'Certificate technical record chain was not found.'); return }
    const { jsPDF } = await import('jspdf')
    const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'})
    pdf.setFillColor(21,52,57);pdf.rect(0,0,210,31,'F');pdf.setTextColor(239,246,245);pdf.setFont('helvetica','bold');pdf.setFontSize(19);pdf.text('MIHENK',16,14);pdf.setFontSize(8);pdf.text('CALIBRATION ASSURANCE / CONTROLLED DOCUMENT',16,21);pdf.text(safePdfText(certificate.number),194,16,{align:'right'})
    pdf.setTextColor(24,44,48);pdf.setFontSize(24);pdf.text('CALIBRATION CERTIFICATE',16,49);pdf.setDrawColor(49,119,128);pdf.setLineWidth(.7);pdf.line(16,55,194,55)
    const field=(label:string,value:string,x:number,y:number,w=82)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.setTextColor(93,111,114);pdf.text(label,x,y);pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.setTextColor(24,44,48);pdf.text(safePdfText(value),x,y+6,{maxWidth:w})}
    field('EQUIPMENT',eq.name,16,67);field('ASSET / SERIAL',`${eq.assetNo} / ${eq.serialNo}`,112,67);field('MANUFACTURER / MODEL',`${eq.manufacturer} ${eq.model}`,16,83);field('RANGE / RESOLUTION',`${eq.range} / ${eq.resolution}`,112,83);field('PROCEDURE',`${job.procedure} / ${job.procedureRevision}`,16,99,178);field('CALIBRATION DATE',date(certificate.issuedAt,'EN'),16,116);field('ENVIRONMENT',`${job.environment.temperature.toFixed(1)} C / ${job.environment.humidity.toFixed(1)} %RH`,72,116);field('RESULT','PASS',145,116)
    pdf.setFillColor(232,238,238);pdf.rect(16,132,178,10,'F');pdf.setFontSize(7);pdf.setTextColor(76,94,97);['NOMINAL','REFERENCE','INDICATION','DEVIATION','UNCERTAINTY','DECISION'].forEach((label,index)=>pdf.text(label,19+index*29,138))
    let y=149;job.measurements.slice(0,7).forEach(point=>{pdf.setDrawColor(220,226,226);pdf.line(16,y+5,194,y+5);pdf.setFontSize(8);pdf.setTextColor(28,48,52);[point.nominal,point.reference,point.reading,deviation(point).toFixed(4),point.uncertainty,'PASS'].forEach((value,index)=>pdf.text(safePdfText(value),19+index*29,y));y+=11})
    const standards=job.referenceStandardIds.map(stdId=>state.standards.find(item=>item.id===stdId)).filter(Boolean);pdf.setFillColor(244,247,246);pdf.rect(16,226,178,27,'F');field('METROLOGICAL TRACEABILITY',standards.map(std=>`${std?.assetNo} / ${std?.certificateNo}`).join('  |  ')||'Recorded in controlled technical file',20,234,165)
    pdf.setDrawColor(210,219,219);pdf.line(16,270,194,270);field('CALIBRATION TECHNICIAN',job.technician,16,277);field('TECHNICAL REVIEWER',job.reviewer,112,277);pdf.setFontSize(6.5);pdf.setTextColor(105,119,122);pdf.text(`Verification: DEMO-${safePdfText(certificate.id).toUpperCase()}  |  Revision ${certificate.revision}  |  Generated by Mihenk local product demo`,16,292)
    pdf.save(`${safePdfText(certificate.number)}-calibration-certificate.pdf`)
  }
  const updateJob = (jobId:string, updater:(job:CalibrationJob)=>CalibrationJob, message?:string) => commit({...state,jobs:state.jobs.map(job => job.id === jobId ? updater(job) : job)},message)

  const renderQueue = () => <MedicalDashboard state={state} locale={locale} onCreateJob={openJobForm} onAddEquipment={()=>openEquipmentForm()} onOpenJob={openWorkbench} onNavigate={navigate}/>

  const renderEquipment = () => <section className="mh-page"><header className="mh-page-head"><div><span>ASSET MASTER / CONTROLLED RECORD</span><h1>{c.registry}</h1><p>{locale === 'TR' ? 'Cihaz kimliği, metrolojik özellik, sorumluluk ve kalibrasyon planı tek sicilde.' : 'Identity, metrological characteristics, ownership and calibration plan in one controlled registry.'}</p></div><Button renderIcon={Add} onClick={() => openEquipmentForm()}>{c.addEquipment}</Button></header><div className="mh-equipment-table"><div className="mh-table-head"><span>{c.device}</span><span>{c.owner}</span><span>{c.nextDate}</span><span>{c.criticality}</span><span>{c.status}</span><span></span></div>{state.equipment.map((eq,rowIndex) => <article key={eq.id} className="dk-row" style={stagger(rowIndex)}><div><b>{businessTerm(eq.name,locale)}</b><small>{eq.assetNo} · {eq.manufacturer} {eq.model}</small><em>{dec(eq.range,locale)} / {dec(eq.resolution,locale)}</em></div><div><b>{eq.owner}</b><small>{businessTerm(eq.facility,locale)}</small><em>{businessTerm(eq.department,locale)}</em></div><div><b>{date(eq.nextCalibration,locale)}</b><small>{eq.intervalMonths} {locale === 'TR' ? 'ay periyot' : 'month interval'}</small></div><strong className={`mh-criticality c-${eq.criticality.toLowerCase()}`}>{eq.criticality}</strong><StatusTag value={eq.status} locale={locale}/><div className="mh-row-actions"><Button hasIconOnly iconDescription={c.edit} renderIcon={Edit} kind="ghost" size="sm" onClick={() => openEquipmentForm(eq)}/><Button hasIconOnly iconDescription={c.delete} renderIcon={TrashCan} kind="danger--ghost" size="sm" onClick={() => deleteEquipment(eq)}/></div></article>)}</div></section>

  const renderPlan = () => {
    /* Plan şeridi bugünden başlar: soldaki kırmızı çizgi bugünü gösterir, veri
       bugüne kaydığı için eksen de bugünden türetilir. */
    const start=new Date();start.setHours(0,0,0,0)
    const horizonDays=56
    const position=(value:string)=>Math.max(1.5,Math.min(95,((new Date(value).getTime()-start.getTime())/86400000)/horizonDays*100))
    const overdue=state.equipment.filter(eq=>eq.nextCalibration<today()).length
    const in30=shiftDate(today(),30);const due30=state.equipment.filter(eq=>eq.nextCalibration>=today()&&eq.nextCalibration<=in30).length
    const critical=state.equipment.filter(eq=>eq.criticality==='A').length
    /* Eksen etiketleri de aynı başlangıçtan türetilir; sabit yazılınca
       takvim kaydığında işaretlerle örtüşmüyordu. */
    const weekLabel=new Intl.DateTimeFormat(locale==='TR'?'tr-TR':'en-GB',{day:'2-digit',month:'short'})
    const weeks=Array.from({length:8},(_,index)=>{const day=new Date(start);day.setDate(day.getDate()+index*7);return weekLabel.format(day).replace('.','')})
    return <section className="mh-page mh-plan-page"><header className="mh-page-head"><div><span>CAPACITY / 8 WEEK HORIZON</span><h1>{locale==='TR'?'8 haftalık kalibrasyon planı':'8-Week Calibration Plan'}</h1><p>{locale === 'TR' ? 'Termin yükü, laboratuvar kapasitesi ve kritik cihaz kapsamı gerçek takvim ekseninde birlikte planlanır.' : 'Due load, laboratory capacity and critical equipment coverage are planned together on a real calendar axis.'}</p></div></header><section className="mh-plan-summary"><article className="dk-rise" style={stagger(0)}><small>{locale==='TR'?'GECİKMİŞ':'OVERDUE'}</small><b className="dk-num">{overdue}</b><span>{locale==='TR'?'acil planlama gerekiyor':'requires immediate planning'}</span></article><article className="dk-rise" style={stagger(1)}><small>{locale==='TR'?'30 GÜN İÇİNDE':'DUE WITHIN 30 DAYS'}</small><b className="dk-num">{due30}</b><span>{locale==='TR'?'kalibrasyon terminli':'calibrations due'}</span></article><article className="dk-rise" style={stagger(2)}><small>{locale==='TR'?'KRİTİK SINIF A':'CRITICAL CLASS A'}</small><b className="dk-num">{critical}</b><span>{locale==='TR'?'üretim etkili cihaz':'production-impact assets'}</span></article><article className="dk-rise" style={stagger(3)}><small>{locale==='TR'?'PLAN KAPSAMI':'PLAN COVERAGE'}</small><b className="dk-num">{pct(100,locale)}</b><span>{state.equipment.length} {locale==='TR'?'cihaz takvimde':'assets scheduled'}</span></article></section><div className="mh-plan"><div className="mh-plan-axis">{weeks.map(label=><span key={label}>{label}</span>)}</div>{state.equipment.map((eq,rowIndex)=>{const isOverdue=eq.nextCalibration<today();const left=position(eq.nextCalibration);return <article key={eq.id} className="dk-row" style={stagger(rowIndex)}><div><b>{eq.assetNo}</b><small>{businessTerm(eq.name,locale)}</small><em>{eq.intervalMonths} {locale==='TR'?'ay periyot':'month interval'} · {locale==='TR'?'Kritiklik':'Criticality'} {eq.criticality}</em></div><div className="mh-plan-track"><button type="button" title={`${businessTerm(eq.name,locale)} · ${date(eq.nextCalibration,locale)}`} style={{left:`${left}%`}} className={`${eq.criticality==='A'?'critical':''} ${isOverdue?'overdue':''} ${left>82?'far':''}`} onClick={()=>openEquipmentForm(eq)}><i/><span><b>{date(eq.nextCalibration,locale)}</b><small>{isOverdue?(locale==='TR'?'Gecikmiş':'Overdue'):(locale==='TR'?'Planlı termin':'Scheduled')}</small></span></button></div></article>})}</div></section>
  }

  const renderStandards = () => <section className="mh-page"><header className="mh-page-head"><div><span>TRACEABILITY / REFERENCE CHAIN</span><h1>{c.standardsTitle}</h1><p>{locale === 'TR' ? 'Kalibrasyonda kullanılan referansların kapsamı, belirsizliği ve sertifika geçerliliği.' : 'Scope, uncertainty and certificate validity of standards used in calibration.'}</p></div><Button renderIcon={Add} onClick={()=>openStandardForm()}>{locale==='TR'?'Referans ekle':'Add Reference'}</Button></header><div className="mh-standard-grid">{state.standards.map((std,cardIndex)=><article key={std.id} className="dk-rise" style={stagger(cardIndex)}><header><Chemistry size={24}/><div className="mh-standard-actions"><StatusTag value={std.status} locale={locale}/><Button hasIconOnly iconDescription={c.edit} renderIcon={Edit} kind="ghost" size="sm" onClick={()=>openStandardForm(std)}/><Button hasIconOnly iconDescription={c.delete} renderIcon={TrashCan} kind="danger--ghost" size="sm" onClick={()=>deleteStandard(std)}/></div></header><span>{std.assetNo}</span><h2>{businessTerm(std.name,locale)}</h2><p>{dec(std.scope,locale)}</p><dl><div><dt>{locale==='TR'?'Sertifika':'Certificate'}</dt><dd>{std.certificateNo}</dd></div><div><dt>{locale==='TR'?'Geçerlilik':'Valid Until'}</dt><dd>{date(std.validUntil,locale)}</dd></div></dl></article>)}</div></section>

  const renderImpacts = () => <section className="mh-page"><header className="mh-page-head"><div><span>OOT / PRODUCT IMPACT</span><h1>{c.impactsTitle}</h1><p>{locale === 'TR' ? 'Tolerans dışı cihazın geriye dönük ürün, lot ve proses etkisini kanıt zinciriyle yönetin.' : 'Manage retrospective product, lot and process impact of out-of-tolerance equipment with evidence.'}</p></div></header><div className="mh-impact-list">{state.impacts.map((impact,rowIndex)=>{const eq=state.equipment.find(item=>item.id===impact.equipmentId);return <article key={impact.id} className="dk-row" style={stagger(rowIndex)}><div className="mh-impact-code"><span>{impact.id.toUpperCase()}</span><StatusTag value={impact.status} locale={locale}/></div><div><small>{locale==='TR'?'ETKİLENEN CİHAZ':'AFFECTED EQUIPMENT'}</small><h2>{businessTerm(eq?.name,locale)}</h2><p>{eq?.assetNo} · {businessTerm(eq?.department,locale)}</p></div><div><small>{locale==='TR'?'İNCELEME DÖNEMİ':'ASSESSMENT PERIOD'}</small><b>{date(impact.affectedFrom,locale)} — {date(impact.affectedTo,locale)}</b><p>{impact.reviewedLots||0} / {impact.affectedLots} {locale==='TR'?'lot incelendi':'lots reviewed'}</p></div><div><small>{c.owner.toUpperCase()}</small><b>{impact.owner}</b><StatusTag value={impact.risk} locale={locale}/></div><Button kind="tertiary" renderIcon={ArrowRight} onClick={()=>openImpact(impact)}>{locale==='TR'?'Değerlendirmeyi aç':'Open Assessment'}</Button></article>})}</div></section>

  const renderCertificates = () => <section className="mh-page"><header className="mh-page-head"><div><span>CONTROLLED DOCUMENT / RELEASE</span><h1>{c.certificatesTitle}</h1><p>{locale === 'TR' ? 'Teknik onaydan yayıma çıkan sertifikalar ve değiştirilemez revizyon geçmişi.' : 'Certificates released after technical approval with immutable revision history.'}</p></div></header><div className="mh-certificate-list">{state.certificates.map((cert,rowIndex)=>{const eq=state.equipment.find(item=>item.id===cert.equipmentId);return <article key={cert.id} className="dk-row" style={stagger(rowIndex)}><Document size={28}/><div><span>{cert.number}</span><h2>{businessTerm(eq?.name,locale)}</h2><p>{eq?.assetNo} · Rev. {cert.revision}</p></div><div><small>{locale==='TR'?'YAYIM TARİHİ':'ISSUED'}</small><b>{date(cert.issuedAt,locale)}</b></div><Button kind="ghost" renderIcon={Document} onClick={()=>setSelectedCertificate(cert)}>{locale==='TR'?'Sertifikayı görüntüle':'View Certificate'}</Button></article>})}</div></section>

  const renderWorkbench = () => {
    const job=state.jobs.find(item=>item.id===activeJobId) || state.jobs[0]
    if (!job) return null
    const eq=equipmentFor(state,job)
    const standards=job.referenceStandardIds.map(stdId=>state.standards.find(item=>item.id===stdId)).filter(Boolean)
    const failed=job.measurements.filter(point=>!pointPasses(point,eq?.tolerance || 0))
    const updatePoint=(pointId:string,key:'reference'|'reading'|'uncertainty',value:number)=>updateJob(job.id,current=>({...current,measurements:current.measurements.map(point=>point.id===pointId?{...point,[key]:value}:point),result:'pending'}))
    const addPoint=()=>updateJob(job.id,current=>({...current,measurements:[...current.measurements,{id:id('mp'),nominal:0,reference:0,reading:0,uncertainty:0,unit:eq?.unit||''}]}))
    const submit=()=>{
      if (!job.measurements.length) { setNotice(locale==='TR'?'En az bir ölçüm noktası girin.':'Enter at least one measurement point.'); return }
      const result:CalibrationJob['result']=failed.length?'fail':'pass'
      const nextJobs=state.jobs.map(item=>item.id===job.id?{...item,status:'review' as const,result}:item)
      let nextEquipment=state.equipment
      let nextImpacts=state.impacts
      if (result==='fail' && eq) {
        nextEquipment=state.equipment.map(item=>item.id===eq.id?{...item,status:'quarantine' as const}:item)
        if (!state.impacts.some(item=>item.jobId===job.id)) nextImpacts=[{id:id('imp'),jobId:job.id,equipmentId:eq.id,openedAt:today(),affectedFrom:eq.lastCalibration,affectedTo:today(),risk:eq.criticality==='A'?'critical':'high',affectedLots:eq.criticality==='A'?18:6,owner:eq.owner,status:'open'},...state.impacts]
      }
      commit({...state,jobs:nextJobs,equipment:nextEquipment,impacts:nextImpacts},result==='fail'?(locale==='TR'?'Tolerans dışı sonuç: cihaz karantinaya alındı ve etki kaydı açıldı.':'Out-of-tolerance result: equipment quarantined and impact record opened.'):(locale==='TR'?'Ölçüm seti teknik incelemeye gönderildi.':'Measurement set submitted for technical review.'))
    }
    const approve=()=>{
      if (job.status!=='review' || job.result==='fail') { setNotice(locale==='TR'?'Yalnızca uygun sonuçlu teknik inceleme kaydı onaylanabilir.':'Only a passing technical-review record can be approved.'); return }
      const certificate={id:id('crt'),jobId:job.id,equipmentId:job.equipmentId,number:`MH-2026-${String(state.certificates.length+842).padStart(5,'0')}`,issuedAt:today(),revision:0}
      commit({...state,jobs:state.jobs.map(item=>item.id===job.id?{...item,status:'approved',result:'pass'}:item),certificates:[certificate,...state.certificates]},locale==='TR'?'Sertifika oluşturuldu ve kayıt yayımlandı.':'Certificate issued and record released.')
    }
    return <section className="mh-workbench"><header className="mh-workbench-head"><Button hasIconOnly iconDescription={c.queue} kind="ghost" renderIcon={ArrowLeft} onClick={()=>navigate('queue')}/><div><span>{job.workOrderNo} / {job.procedureRevision}</span><h1>{c.workbench}</h1></div><div><StatusTag value={job.status} locale={locale}/><Button kind="tertiary" renderIcon={ArrowRight} onClick={submit}>{c.submitReview}</Button><Button renderIcon={Checkmark} disabled={job.status!=='review'||job.result==='fail'} onClick={approve}>{c.approve}</Button></div></header><div className="mh-device-strip"><div><small>{c.device.toLocaleUpperCase(locale==='TR'?'tr-TR':'en-US')}</small><h2>{businessTerm(eq?.name,locale)}</h2><p>{eq?.assetNo} · {eq?.manufacturer} {eq?.model} · S/N {eq?.serialNo}</p></div><dl><div><dt>{locale==='TR'?'ARALIK / ÇÖZÜNÜRLÜK':'RANGE / RESOLUTION'}</dt><dd>{dec(eq?.range,locale)} / {dec(eq?.resolution,locale)}</dd></div><div><dt>{locale==='TR'?'KABUL SINIRI':'ACCEPTANCE LIMIT'}</dt><dd>± {num(eq?.tolerance||0,locale,String(eq?.tolerance||0).split('.')[1]?.length||1)} {eq?.unit}</dd></div><div><dt>{c.technician.toLocaleUpperCase(locale==='TR'?'tr-TR':'en-US')}</dt><dd>{job.technician}</dd></div></dl></div><div className="mh-workbench-grid"><main><section className="mh-workbench-section"><header><div><span>01 / DATA ACQUISITION</span><h2>{c.measurements}</h2></div><Button renderIcon={Add} kind="ghost" onClick={addPoint}>{c.addPoint}</Button></header><div className="mh-measure-table"><div><span>#</span><span>{c.nominal}</span><span>{c.reference}</span><span>{c.reading}</span><span>{c.deviation}</span><span>{c.uncertainty}</span><span>{c.decisionLabel}</span></div>{job.measurements.map((point,index)=>{const pass=pointPasses(point,eq?.tolerance||0);return <article key={point.id}><b>{String(index+1).padStart(2,'0')}</b><label><span>{c.nominal}</span><NumberInput hideSteppers locale={numberLocale} value={point.nominal} readOnly id={`nominal-${point.id}`} label=""/></label><label><span>{c.reference}</span><NumberInput hideSteppers locale={numberLocale} value={point.reference} id={`reference-${point.id}`} label="" onChange={(_,data)=>updatePoint(point.id,'reference',Number(data.value))}/></label><label><span>{c.reading}</span><NumberInput hideSteppers locale={numberLocale} value={point.reading} id={`reading-${point.id}`} label="" onChange={(_,data)=>updatePoint(point.id,'reading',Number(data.value))}/></label><strong className={pass?'':'fail'}>{num(deviation(point),locale,4)} {point.unit}</strong><label><span>{c.uncertainty}</span><NumberInput hideSteppers locale={numberLocale} value={point.uncertainty} id={`uncertainty-${point.id}`} label="" onChange={(_,data)=>updatePoint(point.id,'uncertainty',Number(data.value))}/></label><StatusTag value={pass?'pass':'fail'} locale={locale}/></article>})}</div></section><section className="mh-workbench-section mh-notes"><span>02 / TECHNICAL RECORD</span><h2>{c.notes}</h2><textarea value={job.notes} onChange={event=>updateJob(job.id,current=>({...current,notes:event.target.value}))} onBlur={()=>saveState(state)} maxLength={1000}/></section></main><aside className="mh-control-rail"><section className="mh-condition-card"><span>{locale==='TR'?'KONTROLLÜ KOŞULLAR':'CONTROL CONDITIONS'}</span><h2>{c.environment}</h2><dl><div><dt>{locale==='TR'?'Sıcaklık':'Temperature'}</dt><dd>{num(job.environment.temperature,locale)} °C</dd><i className="ok">ISO 17025</i></div><div><dt>{locale==='TR'?'Bağıl nem':'Relative Humidity'}</dt><dd>{num(job.environment.humidity,locale)} %RH</dd><i className="ok">{locale==='TR'?'%18–55 aralığı':'18–55% range'}</i></div></dl></section><section className="mh-trace-card"><span>{locale==='TR'?'İZLENEBİLİRLİK':'TRACEABILITY'}</span><h2>{c.standards}</h2>{standards.length?standards.map(std=><article key={std?.id}><b>{businessTerm(std?.name,locale)}</b><small>{std?.certificateNo}</small><StatusTag value={std?.status||'valid'} locale={locale}/></article>):<p>{locale==='TR'?'Referans standardı henüz atanmadı.':'No reference standard assigned.'}</p>}</section><section className={failed.length?'mh-live-decision fail':'mh-live-decision'}><span>{locale==='TR'?'CANLI KARAR':'LIVE DECISION'}</span><div><b>{failed.length?failed.length:job.measurements.length}</b><h2>{failed.length?(locale==='TR'?'Başarısız nokta':'Failed Points'):(locale==='TR'?'Uygun ölçüm noktası':'Passing Points')}</h2></div><p>{failed.length?(locale==='TR'?'Belirsizlik dahil kabul sınırı aşılıyor.':'Acceptance limit is exceeded including uncertainty.'):(locale==='TR'?'Girilen noktalar kabul sınırı içinde.':'Entered points are within acceptance limit.')}</p></section></aside></div></section>
  }

  const certificateJob=selectedCertificate?state.jobs.find(item=>item.id===selectedCertificate.jobId):undefined
  const certificateEquipment=selectedCertificate?state.equipment.find(item=>item.id===selectedCertificate.equipmentId):undefined
  const certificateStandards=certificateJob?.referenceStandardIds.map(stdId=>state.standards.find(item=>item.id===stdId)).filter(Boolean)||[]
  const content = view==='queue'?renderQueue():view==='equipment'?renderEquipment():view==='plan'?renderPlan():view==='standards'?renderStandards():view==='impacts'?renderImpacts():view==='certificates'?renderCertificates():renderWorkbench()
  const navItems:[View,string][]=[['queue',c.queue],['equipment',c.equipment],['plan',c.plan],['standards',c.standards],['impacts',c.impacts],['certificates',c.certificates]]
  return <div className="mh-app dk">
    <header className="mh-shell-header"><button className="mh-brand" onClick={()=>navigate('queue')}><i>M</i><span><b>mihenk</b><small>CALIBRATION ASSURANCE</small></span></button><nav aria-label={locale==='TR'?'Ürün menüsü':'Product navigation'}>{navItems.map(([key,label])=><button key={key} className={view===key||(view==='workbench'&&key==='queue')?'active':''} onClick={()=>navigate(key)}>{label}{key==='impacts'&&state.impacts.filter(item=>item.status!=='closed').length>0?<i>{state.impacts.filter(item=>item.status!=='closed').length}</i>:null}</button>)}</nav><div className="mh-shell-tools"><button className="mh-language" onClick={()=>setLocale(locale==='TR'?'EN':'TR')}><b>{locale}</b><span>{locale==='TR'?'EN':'TR'}</span></button><button className="mh-reset" onClick={()=>{const next=resetState();setState(next);setNotice(locale==='TR'?'Demo verisi başlangıç durumuna getirildi.':'Demo data restored.')}}><Renew size={16}/><span>{c.reset}</span></button></div></header>
    {notice&&<InlineNotification className="mh-notification" kind="info" lowContrast title={notice} hideCloseButton={false} onClose={()=>setNotice('')}/>}<div className="mh-content" key={view}><div className="dk-swap">{content}</div></div>
    <Modal open={equipmentModal} modalHeading={editingEquipment ? `${c.edit}: ${editingEquipment.assetNo}` : c.addEquipment} primaryButtonText={c.save} secondaryButtonText={c.cancel} onRequestClose={()=>setEquipmentModal(false)} onRequestSubmit={saveEquipment} size="lg" className="mh-equipment-modal">
      <div className="mh-form-shell">
        <div className="mh-modal-intro"><span>ASSET MASTER / 01</span><b>{locale==='TR'?'Ölçüm cihazı ana kaydı':'Measurement equipment master record'}</b><p>{locale==='TR'?'Kimlik, metrolojik kapasite ve operasyon sorumluluğunu tek kontrollü kayıtta tanımlayın.':'Define identity, metrological capability and operational ownership in one controlled record.'}</p></div>
        <section className="mh-form-section"><header><span>01</span><div><b>{locale==='TR'?'Cihaz kimliği':'Equipment identity'}</b><small>{locale==='TR'?'Sicil, üretici ve seri bilgileri':'Asset, manufacturer and serial details'}</small></div></header><div className="mh-form-grid">
          <TextInput id="mh-asset" labelText={locale==='TR'?'Sicil numarası':'Asset Number'} required value={equipmentDraft.assetNo||''} placeholder="MTR-PR-0142" onChange={e=>setEquipmentDraft({...equipmentDraft,assetNo:e.target.value})}/>
          <TextInput id="mh-name" labelText={locale==='TR'?'Cihaz adı':'Equipment Name'} required value={equipmentDraft.name||''} placeholder={locale==='TR'?'Örn. Dijital basınç kalibratörü':'e.g. Digital pressure calibrator'} onChange={e=>setEquipmentDraft({...equipmentDraft,name:e.target.value})}/>
          <TextInput id="mh-maker" labelText={locale==='TR'?'Üretici':'Manufacturer'} required value={equipmentDraft.manufacturer||''} placeholder="Demo Calibration" onChange={e=>setEquipmentDraft({...equipmentDraft,manufacturer:e.target.value})}/>
          <TextInput id="mh-model" labelText="Model" required value={equipmentDraft.model||''} placeholder="6270A" onChange={e=>setEquipmentDraft({...equipmentDraft,model:e.target.value})}/>
          <TextInput id="mh-serial" labelText={locale==='TR'?'Seri numarası':'Serial Number'} required value={equipmentDraft.serialNo||''} placeholder="SN-240184" onChange={e=>setEquipmentDraft({...equipmentDraft,serialNo:e.target.value})}/>
          <MihenkSelect id="mh-category" label={locale==='TR'?'Ölçüm büyüklüğü':'Measurement Discipline'} value={equipmentDraft.category||''} onChange={value=>setEquipmentDraft({...equipmentDraft,category:value})} options={[{value:'',label:locale==='TR'?'Ölçüm büyüklüğü seçin':'Select measurement discipline'},...['Basınç','Sıcaklık','Elektrik','Kütle','Akış','Boyutsal'].map(item=>({value:item,label:businessTerm(item,locale) as string}))]}/>
        </div></section>
        <section className="mh-form-section"><header><span>02</span><div><b>{locale==='TR'?'Metrolojik kapasite':'Metrological capability'}</b><small>{locale==='TR'?'Aralık, çözünürlük ve kabul kriteri':'Range, resolution and acceptance criteria'}</small></div></header><div className="mh-form-grid">
          <TextInput id="mh-range" labelText={locale==='TR'?'Ölçüm aralığı':'Measurement Range'} value={equipmentDraft.range||''} placeholder="-0,9…35 bar" onChange={e=>setEquipmentDraft({...equipmentDraft,range:e.target.value})}/>
          <TextInput id="mh-resolution" labelText={locale==='TR'?'Çözünürlük':'Resolution'} value={equipmentDraft.resolution||''} placeholder="0,001 bar" onChange={e=>setEquipmentDraft({...equipmentDraft,resolution:e.target.value})}/>
          <NumberInput hideSteppers locale={numberLocale} id="mh-tolerance" label={locale==='TR'?'Kabul sınırı':'Acceptance Limit'} min={0} step={0.001} value={equipmentDraft.tolerance||0} onChange={(_,data)=>setEquipmentDraft({...equipmentDraft,tolerance:Number(data.value)})}/>
          <TextInput id="mh-unit" labelText={locale==='TR'?'Birim':'Unit'} value={equipmentDraft.unit||''} placeholder="bar" onChange={e=>setEquipmentDraft({...equipmentDraft,unit:e.target.value})}/>
          <NumberInput hideSteppers locale={numberLocale} id="mh-interval" label={locale==='TR'?'Kalibrasyon periyodu (ay)':'Calibration Interval (months)'} min={1} max={60} value={equipmentDraft.intervalMonths||12} onChange={(_,data)=>setEquipmentDraft({...equipmentDraft,intervalMonths:Number(data.value)})}/>
          <MihenkSelect id="mh-criticality" label={c.criticality} value={equipmentDraft.criticality||'B'} onChange={value=>setEquipmentDraft({...equipmentDraft,criticality:value as Equipment['criticality']})} options={['A','B','C'].map(item=>({value:item,label:`${locale==='TR'?'Sınıf':'Class'} ${item}`}))}/>
        </div></section>
        <section className="mh-form-section"><header><span>03</span><div><b>{locale==='TR'?'Konum ve sorumluluk':'Location and ownership'}</b><small>{locale==='TR'?'Cihazın kullanıldığı operasyon alanı':'Operational area where the equipment is used'}</small></div></header><div className="mh-form-grid">
          <TextInput id="mh-facility" labelText={locale==='TR'?'Tesis':'Facility'} required value={equipmentDraft.facility||''} placeholder={locale==='TR'?'İstanbul Üretim Tesisi':'Istanbul Manufacturing Site'} onChange={e=>setEquipmentDraft({...equipmentDraft,facility:e.target.value})}/>
          <TextInput id="mh-department" labelText={locale==='TR'?'Bölüm / Hat':'Department / Line'} required value={equipmentDraft.department||''} placeholder={locale==='TR'?'Steril Dolum Hattı':'Sterile Filling Line'} onChange={e=>setEquipmentDraft({...equipmentDraft,department:e.target.value})}/>
          <MihenkSelect id="mh-owner" label={c.owner} value={equipmentDraft.owner||''} onChange={value=>setEquipmentDraft({...equipmentDraft,owner:value})} options={[{value:'',label:locale==='TR'?'Ekipman sorumlusu seçin':'Select equipment owner'},...['Demo Kullanıcı 10','Demo Kullanıcı 8','Demo Kullanıcı 7'].map(item=>({value:item,label:item}))]}/>
          <MihenkSelect id="mh-status" label={c.status} value={equipmentDraft.status||'active'} onChange={value=>setEquipmentDraft({...equipmentDraft,status:value as Equipment['status']})} options={['active','due','quarantine','inactive'].map(item=>({value:item,label:(statusText[locale] as Record<string,string>)[item]}))}/>
        </div></section>
      </div>
    </Modal>
    <Modal open={jobModal} modalHeading={c.newJob} primaryButtonText={locale==='TR'?'İş emrini oluştur':'Create Work Order'} secondaryButtonText={c.cancel} onRequestClose={()=>setJobModal(false)} onRequestSubmit={saveJob} size="lg" className="mh-equipment-modal">
      <div className="mh-form-shell">
        <div className="mh-modal-intro"><span>CALIBRATION INTAKE / 01</span><b>{locale==='TR'?'Kontrollü kalibrasyon iş emri':'Controlled calibration work order'}</b><p>{locale==='TR'?'Cihazı, teknik yöntemi ve sorumlu zincirini tanımlayın; kayıt doğrudan canlı iş kuyruğuna alınır.':'Define the equipment, technical method and responsibility chain; the record enters the live queue immediately.'}</p></div>
        <section className="mh-form-section"><header><span>01</span><div><b>{locale==='TR'?'İş kapsamı':'Work scope'}</b><small>{locale==='TR'?'Cihaz, öncelik ve tamamlanma hedefi':'Equipment, priority and completion target'}</small></div></header><div className="mh-form-grid">
          <MihenkSelect id="mh-job-equipment" label={c.device} value={jobDraft.equipmentId||''} onChange={value=>setJobDraft({...jobDraft,equipmentId:value})} options={[{value:'',label:locale==='TR'?'Kalibre edilecek cihazı seçin':'Select equipment to calibrate'},...state.equipment.filter(item=>item.status!=='inactive').map(item=>({value:item.id,disabled:item.status==='quarantine',label:`${item.assetNo} · ${businessTerm(item.name,locale)}${item.status==='quarantine'?(locale==='TR'?' · KARANTİNA':' · QUARANTINED'):''}`}))]}/>
          <MihenkSelect id="mh-job-priority" label={c.priority} value={jobDraft.priority||'normal'} onChange={value=>setJobDraft({...jobDraft,priority:value as CalibrationJob['priority']})} options={['normal','high','critical'].map(item=>({value:item,label:(statusText[locale] as Record<string,string>)[item]}))}/>
          <TextInput id="mh-job-due" type="datetime-local" labelText={c.due} required value={jobDraft.dueAt||''} onChange={e=>setJobDraft({...jobDraft,dueAt:e.target.value})}/>
          <MihenkSelect id="mh-job-technician" label={c.technician} value={jobDraft.technician||''} onChange={value=>setJobDraft({...jobDraft,technician:value})} options={['Demo Kullanıcı 10','Demo Kullanıcı 8','Demo Kullanıcı 7'].map(item=>({value:item,label:item}))}/>
        </div></section>
        <section className="mh-form-section"><header><span>02</span><div><b>{locale==='TR'?'Teknik yöntem ve onay zinciri':'Technical method and approval chain'}</b><small>{locale==='TR'?'Prosedür, referans standardı ve teknik inceleyen':'Procedure, reference standard and technical reviewer'}</small></div></header><div className="mh-form-grid">
          <TextInput id="mh-job-procedure" labelText={c.procedure} required value={jobDraft.procedure||''} placeholder={locale==='TR'?'Örn. Karşılaştırmalı basınç kalibrasyonu':'e.g. Comparative pressure calibration'} onChange={e=>setJobDraft({...jobDraft,procedure:e.target.value})}/>
          <TextInput id="mh-job-revision" labelText={locale==='TR'?'Prosedür / revizyon kodu':'Procedure / Revision Code'} required value={jobDraft.procedureRevision||''} placeholder="PR-BS-07 / R06" onChange={e=>setJobDraft({...jobDraft,procedureRevision:e.target.value})}/>
          <MihenkSelect id="mh-job-standard" label={locale==='TR'?'Kullanılacak referans standardı':'Reference Standard'} value={jobDraft.referenceStandardIds?.[0]||''} onChange={value=>setJobDraft({...jobDraft,referenceStandardIds:value?[value]:[]})} options={[{value:'',label:locale==='TR'?'Teknik aşamada atanacak':'Assign during technical stage'},...state.standards.filter(item=>item.status!=='expired').map(item=>({value:item.id,label:`${item.assetNo} · ${businessTerm(item.name,locale)} · ${date(item.validUntil,locale)}`}))]}/>
          <MihenkSelect id="mh-job-reviewer" label={locale==='TR'?'Teknik inceleyen':'Technical Reviewer'} value={jobDraft.reviewer||''} onChange={value=>setJobDraft({...jobDraft,reviewer:value})} options={['Dr. Nihan Sarp','Eylül Şen'].map(item=>({value:item,label:item}))}/>
          <TextInput className="mh-form-span" id="mh-job-notes" labelText={c.notes} value={jobDraft.notes||''} placeholder={locale==='TR'?'Kabul koşulu, müşteri talebi veya üretim etkisini açıklayın':'Describe acceptance conditions, customer request or production impact'} onChange={e=>setJobDraft({...jobDraft,notes:e.target.value})}/>
        </div></section>
      </div>
    </Modal>
    <Modal open={!!selectedCertificate} modalHeading={selectedCertificate?.number||c.certificates} primaryButtonText={locale==='TR'?'PDF indir':'Download PDF'} secondaryButtonText={c.cancel} onRequestClose={()=>setSelectedCertificate(null)} onRequestSubmit={()=>selectedCertificate&&downloadCertificate(selectedCertificate)} size="lg" className="mh-certificate-modal"><div className="mh-certificate-document"><header><div><i>M</i><span><b>mihenk</b><small>CALIBRATION ASSURANCE</small></span></div><div><small>{locale==='TR'?'KONTROLLÜ DOKÜMAN':'CONTROLLED DOCUMENT'}</small><b>{selectedCertificate?.number}</b><span>Rev. {selectedCertificate?.revision}</span></div></header><section className="mh-cert-title"><span>ISO/IEC 17025 WORKFLOW RECORD</span><h1>{locale==='TR'?'Kalibrasyon Sertifikası':'Calibration Certificate'}</h1><p>{locale==='TR'?'Bu sertifika, aşağıda tanımlanan cihaz için gerçekleştirilen kalibrasyon sonuçlarını ve metrolojik izlenebilirlik zincirini kayıt altına alır.':'This certificate records calibration results and the metrological traceability chain for the equipment identified below.'}</p></section><section className="mh-cert-identification"><div><small>{c.device.toLocaleUpperCase(locale==='TR'?'tr-TR':'en-US')}</small><b>{businessTerm(certificateEquipment?.name,locale)}</b><span>{certificateEquipment?.manufacturer} {certificateEquipment?.model}</span></div><div><small>{locale==='TR'?'SİCİL / SERİ NUMARASI':'ASSET / SERIAL NUMBER'}</small><b>{certificateEquipment?.assetNo}</b><span>{certificateEquipment?.serialNo}</span></div><div><small>{locale==='TR'?'ARALIK / ÇÖZÜNÜRLÜK':'RANGE / RESOLUTION'}</small><b>{dec(certificateEquipment?.range,locale)}</b><span>{dec(certificateEquipment?.resolution,locale)}</span></div><div><small>{c.procedure.toLocaleUpperCase(locale==='TR'?'tr-TR':'en-US')}</small><b>{certificateJob?.procedureRevision}</b><span>{businessTerm(certificateJob?.procedure,locale)}</span></div></section><section className="mh-cert-conditions"><div><small>{locale==='TR'?'KALİBRASYON TARİHİ':'CALIBRATION DATE'}</small><b>{selectedCertificate&&date(selectedCertificate.issuedAt,locale)}</b></div><div><small>{locale==='TR'?'ÇEVRE KOŞULLARI':'ENVIRONMENT'}</small><b>{num(certificateJob?.environment.temperature||0,locale)} °C · {num(certificateJob?.environment.humidity||0,locale)} %RH</b></div><div><small>{c.result.toLocaleUpperCase(locale==='TR'?'tr-TR':'en-US')}</small><strong>{locale==='TR'?'UYGUN':'PASS'}</strong></div></section><section className="mh-cert-measurements"><header><span>MEASUREMENT RESULTS</span><b>{certificateJob?.measurements.length||0} {locale==='TR'?'ölçüm noktası':'measurement points'}</b></header><div><span>{c.nominal}</span><span>{c.reference}</span><span>{c.reading}</span><span>{c.deviation}</span><span>{c.uncertainty}</span><span>{c.decisionLabel}</span></div>{certificateJob?.measurements.map(point=><article key={point.id}><b>{num(point.nominal,locale,3)} {point.unit}</b><span>{num(point.reference,locale,4)}</span><span>{num(point.reading,locale,4)}</span><span>{num(deviation(point),locale,4)}</span><span>{num(point.uncertainty,locale,4)}</span><StatusTag value="pass" locale={locale}/></article>)}</section><section className="mh-cert-trace"><div><small>{locale==='TR'?'METROLOJİK İZLENEBİLİRLİK':'METROLOGICAL TRACEABILITY'}</small>{certificateStandards.map(std=><p key={std?.id}><b>{businessTerm(std?.name,locale)}</b><span>{std?.assetNo} · {std?.certificateNo} · {dec(std?.scope,locale)}</span></p>)}</div><aside><small>{locale==='TR'?'DOĞRULAMA KODU':'VERIFICATION CODE'}</small><b>DEMO-{selectedCertificate?.id.toUpperCase()}</b><span>{locale==='TR'?'Yerel ürün demosu':'Local product demo'}</span></aside></section><footer><div><small>{locale==='TR'?'KALİBRASYON TEKNİSYENİ':'CALIBRATION TECHNICIAN'}</small><b>{certificateJob?.technician}</b></div><div><small>{locale==='TR'?'TEKNİK İNCELEYEN':'TECHNICAL REVIEWER'}</small><b>{certificateJob?.reviewer}</b></div></footer></div></Modal>
    <Modal open={impactModal} modalHeading={locale==='TR'?'Tolerans dışı etki değerlendirmesi':'Out-of-Tolerance Impact Assessment'} primaryButtonText={c.save} secondaryButtonText={c.cancel} onRequestClose={()=>setImpactModal(false)} onRequestSubmit={saveImpact} size="lg" className="mh-equipment-modal"><div className="mh-impact-form mh-form-shell"><section className="mh-impact-scope"><span>IMPACT SCOPE / {impactDraft?.id.toUpperCase()}</span><h3>{businessTerm(state.equipment.find(item=>item.id===impactDraft?.equipmentId)?.name,locale)}</h3><p>{impactDraft && `${date(impactDraft.affectedFrom,locale)} — ${date(impactDraft.affectedTo,locale)}`} · {impactDraft?.affectedLots} {locale==='TR'?'etkilenen lot':'affected lots'}</p></section><section className="mh-form-section"><header><span>01</span><div><b>{locale==='TR'?'İnceleme kontrolü':'Assessment control'}</b><small>{locale==='TR'?'Sorumlu, durum ve risk sınıflandırması':'Owner, status and risk classification'}</small></div></header><div className="mh-form-grid"><TextInput id="mh-impact-owner" labelText={c.owner} value={impactDraft?.owner||''} onChange={e=>impactDraft&&setImpactDraft({...impactDraft,owner:e.target.value})}/><MihenkSelect id="mh-impact-status" label={c.status} value={impactDraft?.status||'open'} onChange={value=>impactDraft&&setImpactDraft({...impactDraft,status:value as ImpactRecord['status']})} options={['open','assessment','closed'].map(item=>({value:item,label:(statusText[locale] as Record<string,string>)[item]}))}/><NumberInput hideSteppers locale={numberLocale} id="mh-reviewed-lots" label={locale==='TR'?'İncelenen lot':'Reviewed Lots'} min={0} max={impactDraft?.affectedLots||0} value={impactDraft?.reviewedLots||0} onChange={(_,data)=>impactDraft&&setImpactDraft({...impactDraft,reviewedLots:Number(data.value)})}/><MihenkSelect id="mh-impact-risk" label={locale==='TR'?'Risk seviyesi':'Risk Level'} value={impactDraft?.risk||'high'} onChange={value=>impactDraft&&setImpactDraft({...impactDraft,risk:value as ImpactRecord['risk']})} options={['medium','high','critical'].map(item=>({value:item,label:(statusText[locale] as Record<string,string>)[item]||item}))}/></div></section><section className="mh-form-section"><header><span>02</span><div><b>{locale==='TR'?'Teknik değerlendirme':'Technical assessment'}</b><small>{locale==='TR'?'Kök neden, ürün kararı ve kanıt':'Root cause, product disposition and evidence'}</small></div></header><div className="mh-form-textareas"><label className="mh-area-label">{locale==='TR'?'Olası kök neden':'Potential Root Cause'}<textarea value={impactDraft?.rootCause||''} maxLength={600} onChange={e=>impactDraft&&setImpactDraft({...impactDraft,rootCause:e.target.value})}/></label><label className="mh-area-label">{locale==='TR'?'Ürün / lot kararı':'Product / Lot Disposition'}<textarea required value={impactDraft?.disposition||''} maxLength={800} onChange={e=>impactDraft&&setImpactDraft({...impactDraft,disposition:e.target.value})}/></label><label className="mh-area-label">{locale==='TR'?'İnceleme kanıtı ve aksiyon notu':'Assessment Evidence and Action Note'}<textarea value={impactDraft?.actionNote||''} maxLength={1000} onChange={e=>impactDraft&&setImpactDraft({...impactDraft,actionNote:e.target.value})}/></label></div></section></div></Modal>
    <Modal open={standardModal} modalHeading={editingStandard?(locale==='TR'?`Referansı düzenle: ${editingStandard.assetNo}`:`Edit Reference: ${editingStandard.assetNo}`):(locale==='TR'?'Referans standardı ekle':'Add Reference Standard')} primaryButtonText={c.save} secondaryButtonText={c.cancel} onRequestClose={()=>setStandardModal(false)} onRequestSubmit={saveStandard} size="lg" className="mh-equipment-modal"><div className="mh-form-shell"><div className="mh-standard-form-intro"><Chemistry size={24}/><div><b>{locale==='TR'?'Metrolojik izlenebilirlik kaydı':'Metrological Traceability Record'}</b><p>{locale==='TR'?'Sertifika kapsamı ve geçerlilik tarihi, iş emrindeki referans zincirini doğrudan etkiler.':'Certificate scope and validity directly affect the reference chain on work orders.'}</p></div></div><section className="mh-form-section"><header><span>01</span><div><b>{locale==='TR'?'Referans kimliği ve geçerlilik':'Reference identity and validity'}</b><small>{locale==='TR'?'Sicil, sertifika ve ölçüm kapsamı':'Asset, certificate and measurement scope'}</small></div></header><div className="mh-form-grid"><TextInput id="mh-std-asset" labelText={locale==='TR'?'Referans sicil numarası':'Reference Asset Number'} required value={standardDraft.assetNo||''} placeholder="REF-PR-001" onChange={e=>setStandardDraft({...standardDraft,assetNo:e.target.value})}/><TextInput id="mh-std-name" labelText={locale==='TR'?'Referans adı':'Reference Name'} required value={standardDraft.name||''} placeholder={locale==='TR'?'Pnömatik basınç standardı':'Pneumatic pressure standard'} onChange={e=>setStandardDraft({...standardDraft,name:e.target.value})}/><TextInput id="mh-std-certificate" labelText={locale==='TR'?'Sertifika numarası':'Certificate Number'} required value={standardDraft.certificateNo||''} placeholder="UME-26-10482" onChange={e=>setStandardDraft({...standardDraft,certificateNo:e.target.value})}/><TextInput id="mh-std-valid" type="date" labelText={locale==='TR'?'Sertifika geçerlilik tarihi':'Certificate Valid Until'} required value={standardDraft.validUntil||''} onChange={e=>setStandardDraft({...standardDraft,validUntil:e.target.value})}/><label className="mh-area-label mh-form-span">{locale==='TR'?'Kapsam ve belirsizlik':'Scope and Uncertainty'}<textarea required value={standardDraft.scope||''} placeholder={locale==='TR'?'Örn. -0,9…35 bar · U=0,006% FS':'e.g. -0.9…35 bar · U=0.006% FS'} onChange={e=>setStandardDraft({...standardDraft,scope:e.target.value})}/></label></div></section></div></Modal>
  </div>
}
