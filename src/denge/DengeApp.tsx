import React, { useEffect, useMemo, useRef, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { stagger } from '../demo-kit/motion'
import { Empty } from '../demo-kit/ui'
import { Badge, Button, FluentProvider, Input, ProgressBar, Switch, webLightTheme } from '@fluentui/react-components'
import {
  ArrowClockwise24Regular, ArrowSync24Regular, CheckmarkCircle24Regular, Database24Regular,
  DataUsage24Regular, Dismiss24Regular, ErrorCircle24Regular, History24Regular, Home24Regular,
  Play24Regular, Settings24Regular, Warning24Regular
} from '@fluentui/react-icons'
import { loadDengeState, resetDengeState, saveDengeState } from './store'
import type { AuditEvent, DengeState, DengeView, Discrepancy, Flow, FlowStatus, Locale, PendingRecord } from './types'

const views:DengeView[]=['control','queues','flows','reconciliation','failures','mappings','audit']
const labels={
  TR:{control:'Genel bakış',queues:'Sistem bekleyenleri',flows:'Veri akışları',reconciliation:'Fark kontrolü',failures:'Hatalı kayıtlar',mappings:'Veri kuralları',audit:'İşlem geçmişi',
    run:'Akışı çalıştır',retry:'Yeniden işle',open:'Kaydı incele',search:'Kayıt, akış veya anahtar ara',reset:'Demo verisini sıfırla',close:'Siteye dön',
    healthy:'Sağlıklı',warning:'İncelenmeli',failed:'Başarısız',paused:'Duraklatıldı',waiting:'Bekliyor',blocked:'Bloke',retrying:'İşleniyor',resolved:'Çözüldü',critical:'Kritik',high:'Yüksek',medium:'Orta',active:'Aktif'},
  EN:{control:'Overview',queues:'System Queues',flows:'Data Flows',reconciliation:'Difference Review',failures:'Failed Records',mappings:'Data Rules',audit:'Activity History',
    run:'Run Flow',retry:'Reprocess',open:'Review Record',search:'Search record, flow or key',reset:'Reset Demo Data',close:'Back to Site',
    healthy:'Healthy',warning:'Needs Review',failed:'Failed',paused:'Paused',waiting:'Waiting',blocked:'Blocked',retrying:'Processing',resolved:'Resolved',critical:'Critical',high:'High',medium:'Medium',active:'Active'}
}

const navIcons={control:Home24Regular,queues:Database24Regular,flows:ArrowSync24Regular,reconciliation:DataUsage24Regular,failures:ErrorCircle24Regular,mappings:Settings24Regular,audit:History24Regular}
const flowColor:Record<FlowStatus,'success'|'warning'|'danger'|'subtle'>={healthy:'success',warning:'warning',failed:'danger',paused:'subtle'}
const now=()=>new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date())
const fieldLabels:Record<string,{TR:string;EN:string}>={
  available_quantity:{TR:'Mevcut stok',EN:'Available inventory'},
  gib_status:{TR:'E-Fatura durumu',EN:'E-Invoice status'},
  tax_office:{TR:'Vergi dairesi',EN:'Tax office'},
  warehouse_code:{TR:'Depo kodu',EN:'Warehouse code'},
  cost_center:{TR:'Masraf merkezi',EN:'Cost center'}
}
/* Fluent'in varsayılan mavisi Denge'nin lacivert/çelik paletiyle çakışıyordu:
   birincil düğme, ilerleme çubuğu ve anahtar tek marka rengini kullanır. */
const dengeTheme={...webLightTheme,
  colorBrandBackground:'#315f86',colorBrandBackgroundHover:'#2a5375',colorBrandBackgroundPressed:'#22435f',colorBrandBackgroundSelected:'#2a5375',
  colorCompoundBrandBackground:'#315f86',colorCompoundBrandBackgroundHover:'#2a5375',colorCompoundBrandBackgroundPressed:'#22435f',
  colorCompoundBrandStroke:'#315f86',colorCompoundBrandStrokeHover:'#2a5375',colorCompoundBrandStrokePressed:'#22435f',
  colorBrandStroke1:'#315f86',colorBrandStroke2:'#c9d8e3',colorBrandForeground1:'#2b5a7f',colorBrandForeground2:'#22435f',colorBrandForegroundLink:'#2b5a7f',colorBrandForegroundLinkHover:'#22435f',
  colorNeutralForegroundOnBrand:'#ffffff',colorStrokeFocus2:'#315f86',colorBrandBackground2:'#e6eef4'
}

function StatusBadge({status,locale}:{status:string;locale:Locale}){
  const c=labels[locale] as Record<string,string>
  const color=status==='healthy'||status==='resolved'||status==='active'?'success':status==='failed'||status==='critical'||status==='blocked'?'danger':status==='warning'||status==='waiting'||status==='high'?'warning':'informative'
  const statusLabel=status==='open'?(locale==='TR'?'Açık':'Open'):status==='review'?(locale==='TR'?'İncelemede':'Under Review'):status==='draft'?(locale==='TR'?'Taslak':'Draft'):(c[status]||status)
  return <Badge className="dn-badge" appearance="tint" color={color}>{statusLabel}</Badge>
}

export function DengeApp({initialPath='control'}:{initialPath?:string}){
  const first=initialPath.split('/')[0] as DengeView
  const [view,setView]=useState<DengeView>(views.includes(first)?first:'control')
  const [locale,setLocale]=usePref<Locale>('denge.locale','TR')
  // Saat canlı: başlıkta donmuş bir tarih yazmasın
  const [clockMs,setClockMs]=useState(()=>Date.now())
  useEffect(()=>{const timer=window.setInterval(()=>setClockMs(Date.now()),30_000);return()=>window.clearInterval(timer)},[])
  const intlTag=locale==='TR'?'tr-TR':'en-US'
  const clock=new Intl.DateTimeFormat(intlTag,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(clockMs).replace(', ',' · ')
  const todayLabel=new Intl.DateTimeFormat(intlTag,{day:'2-digit',month:'2-digit',year:'numeric'}).format(clockMs)
  const [state,setState]=useState<DengeState>(()=>loadDengeState())
  const [query,setQuery]=useState('')
  const [selected,setSelected]=useState<Discrepancy|null>(null)
  const [selectedPending,setSelectedPending]=useState<PendingRecord|null>(null)
  const [queueSystem,setQueueSystem]=useState('all')
  const [notice,setNotice]=useState('')
  const [journeyStep,setJourneyStep]=useState(-1)
  const journeyTimers=useRef<number[]>([])
  const c=labels[locale]
  const fmt=(value:number)=>value.toLocaleString(intlTag)
  const unitRecords=(count:number)=>`${fmt(count)} ${locale==='TR'?'kayıt':count===1?'record':'records'}`
  const [mappingFlow,setMappingFlow]=useState('')
  const fieldLabel=(field:string)=>fieldLabels[field]?.[locale]||field

  useEffect(()=>()=>journeyTimers.current.forEach(timer=>window.clearTimeout(timer)),[])

  const commit=(next:DengeState,message?:string)=>{setState(next);saveDengeState(next);if(message){setNotice(message);window.setTimeout(()=>setNotice(''),2600)}}
  const addAudit=(base:DengeState,event:Omit<AuditEvent,'id'|'at'>):DengeState=>({...base,audit:[{id:`aud-${Date.now()}`,at:now(),...event},...base.audit]})
  const navigate=(next:DengeView)=>{setView(next);history.pushState({},'',`#/demo/denge/${next}`)}
  const flowById=(id:string)=>state.flows.find(flow=>flow.id===id)
  const filteredFlows=useMemo(()=>state.flows.filter(flow=>`${flow.name} ${flow.source} ${flow.target} ${flow.entity}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))),[state.flows,query])
  const openDiscrepancies=state.discrepancies.filter(item=>item.status!=='resolved')
  const waitingFailures=state.failures.filter(item=>item.status!=='resolved')
  const pendingSystems=useMemo(()=>Array.from(new Set(state.pendingRecords.map(item=>item.system))),[state.pendingRecords])
  const queueSummary=useMemo(()=>pendingSystems.map(system=>{const rows=state.pendingRecords.filter(item=>item.system===system);return {system,records:rows.reduce((sum,item)=>sum+item.itemCount,0),blocked:rows.filter(item=>item.status==='blocked').length,amount:rows.reduce((sum,item)=>sum+(item.amount||0),0)}}),[pendingSystems,state.pendingRecords])
  const visiblePending=state.pendingRecords.filter(item=>(queueSystem==='all'||item.system===queueSystem)&&`${item.reference} ${item.title} ${item.category} ${item.system}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')))

  const runFlow=(flow:Flow)=>{
    journeyTimers.current.forEach(timer=>window.clearTimeout(timer))
    journeyTimers.current=[]
    setJourneyStep(0)
    ;[1,2,3].forEach((step,index)=>journeyTimers.current.push(window.setTimeout(()=>setJourneyStep(step),(index+1)*650)))
    journeyTimers.current.push(window.setTimeout(()=>setJourneyStep(-1),3200))
    let next={...state,flows:state.flows.map(item=>item.id===flow.id?{...item,lastRun:now(),status:item.status==='paused'?'healthy':item.status,records:item.records+Math.max(1,Math.round(item.records*.004))}:item)} as DengeState
    next=addAudit(next,{actor:'Demo Kullanıcı',action:locale==='TR'?'Akış manuel çalıştırıldı':'Flow started manually',resource:flow.id.toUpperCase(),detail:`${flow.source} → ${flow.target}`,level:'info'})
    commit(next,locale==='TR'?`${flow.name} çalışma kuyruğuna alındı.`:`${flow.name} was queued.`)
  }

  const retryFailure=(failureId:string)=>{
    const failure=state.failures.find(item=>item.id===failureId);if(!failure)return
    let next={...state,failures:state.failures.map(item=>item.id===failureId?{...item,status:'retrying' as const,attempts:item.attempts+1}:item)}
    next=addAudit(next,{actor:'Demo Kullanıcı',action:locale==='TR'?'Yeniden işleme başlatıldı':'Reprocessing started',resource:failure.runId,detail:`${failure.code} · ${unitRecords(failure.recordCount)}`,level:'info'})
    commit(next,locale==='TR'?'Kayıtlar güvenli yeniden işleme kuyruğuna alındı.':'Records moved to the safe reprocessing queue.')
  }

  const takePendingForReview=(record:PendingRecord)=>{
    let next={...state,pendingRecords:state.pendingRecords.map(item=>item.id===record.id?{...item,status:'review' as const,owner:'Demo Kullanıcı'}:item)}
    next=addAudit(next,{actor:'Demo Kullanıcı',action:locale==='TR'?'Bekleyen kayıt incelemeye alındı':'Pending record taken for review',resource:record.reference,detail:`${record.system} · ${record.category} · ${unitRecords(record.itemCount)}`,level:'info'})
    commit(next,locale==='TR'?`${record.reference} inceleme sorumluluğunuza alındı.`:`${record.reference} was assigned to you for review.`)
    setSelectedPending({...record,status:'review',owner:'Demo Kullanıcı'})
  }

  const resolveDiscrepancy=(decision:'source'|'target')=>{
    if(!selected)return
    let next={...state,discrepancies:state.discrepancies.map(item=>item.id===selected.id?{...item,status:'resolved' as const}:item)}
    next=addAudit(next,{actor:'Demo Kullanıcı',action:locale==='TR'?'Mutabakat kararı uygulandı':'Reconciliation decision applied',resource:selected.id.toUpperCase(),detail:decision==='source'?`${locale==='TR'?'Kaynak değer korundu':'Source value kept'}: ${selected.sourceValue}`:`${locale==='TR'?'Hedef değer korundu':'Target value kept'}: ${selected.targetValue}`,level:'success'})
    commit(next,locale==='TR'?'Mutabakat kararı kaydedildi ve denetim izine eklendi.':'Decision saved and appended to the audit trail.');setSelected(null)
  }

  const reset=()=>{setState(resetDengeState());setSelected(null);setSelectedPending(null);setQueueSystem('all');setNotice(locale==='TR'?'Denge demo verisi başlangıç durumuna getirildi.':'Denge demo data was restored.')}

  const renderHeader=(eyebrow:string,title:string,_description:string,action?:React.ReactNode)=><header className="dn-view-head"><div><span>{eyebrow}</span><h1>{title}</h1></div>{action}</header>

  const renderControl=()=>{
    const success=state.flows.reduce((sum,item)=>sum+item.successRate,0)/state.flows.length
    const stepClass=(index:number)=>journeyStep===index?'is-current':journeyStep>index?'is-complete':''
    return <>
      {renderHeader(`${locale==='TR'?'ERP VERİ KONTROLÜ':'ERP DATA CONTROL'} / ${todayLabel}`,locale==='TR'?'Sistemler arasındaki veri farklarını yönetin':'Manage Data Differences Across Systems','',<Button appearance="primary" size="large" icon={<Play24Regular/>} onClick={()=>runFlow(state.flows[0])}>{locale==='TR'?'Örnek akışı çalıştır':'Run Sample Flow'}</Button>)}
      <section className={`dn-process-strip${journeyStep>=0?' is-running':''}`} aria-label={locale==='TR'?'Bir verinin Denge içindeki dört adımı':'Four steps of data inside Denge'}>
        <article className={stepClass(0)}><i>01</i><Database24Regular/><div><small>{locale==='TR'?'KAYNAKTAN AL':'COLLECT'}</small><b>{locale==='TR'?'Veriyi getir':'Collect data'}</b></div></article>
        <article className={stepClass(1)}><i>02</i><Settings24Regular/><div><small>{locale==='TR'?'KONTROL ET':'CHECK'}</small><b>{locale==='TR'?'Hatalı alanı bul':'Find invalid fields'}</b></div></article>
        <article className={stepClass(2)}><i>03</i><DataUsage24Regular/><div><small>{locale==='TR'?'KARŞILAŞTIR':'COMPARE'}</small><b>{locale==='TR'?'Doğru değeri seç':'Choose correct value'}</b></div></article>
        <article className={stepClass(3)}><i>04</i><CheckmarkCircle24Regular/><div><small>{locale==='TR'?'GÜVENLE AKTAR':'DELIVER'}</small><b>{locale==='TR'?'Onaylananı gönder':'Send approved data'}</b></div></article>
      </section>
      <section className="dn-kpis">
        <article><span>01</span><small>{locale==='TR'?'AKTARIM BAŞARISI':'TRANSFER SUCCESS'}</small><b>{locale==='TR'?`%${success.toFixed(2).replace('.',',')}`:`${success.toFixed(2)}%`}</b><p>{unitRecords(42108)} · {locale==='TR'?'hedef %99':'target 99%'}</p><ProgressBar value={success/100}/></article>
        <article><span>02</span><small>{locale==='TR'?'KARAR BEKLEYEN FARK':'PENDING DECISIONS'}</small><b>{openDiscrepancies.length}</b><p>{locale==='TR'?'Doğru değer seçilecek':'Correct value required'}</p></article>
        <article><span>03</span><small>{locale==='TR'?'YENİDEN İŞLEME':'REPROCESSING'}</small><b>{waitingFailures.length}</b><p>{locale==='TR'?'Gönderim için hazır':'Ready to resend'}</p></article>
        <article><span>04</span><small>{locale==='TR'?'ORTALAMA SÜRE':'AVERAGE DURATION'}</small><b>34<em> {locale==='TR'?'sn':'s'}</em></b><p>{locale==='TR'?'Hedef 45 sn':'Target 45 s'}</p><ProgressBar value={34/45}/></article>
      </section>
      <section className="dn-control-grid">
        <article className="dn-topology-card">
          <header><div><span>{locale==='TR'?'CANLI VERİ YOLCULUĞU':'LIVE DATA JOURNEY'}</span><h2>{locale==='TR'?'Veri nereden geliyor, nereye gidiyor?':'Where Does the Data Come From and Go?'}</h2></div><Badge appearance="tint" color="success">{locale==='TR'?'5 / 6 bağlantı çalışıyor':'5 / 6 connections active'}</Badge></header>
          <div className="dn-topology">
            <div className="dn-node-stack source"><small>{locale==='TR'?'KAYNAKLAR':'SOURCES'}</small><b>SAP Business One<i>{unitRecords(1248)}</i></b><b>WMS PostgreSQL<i>{unitRecords(18462)}</i></b><b>GİB Gateway<i className="warn">18 {locale==='TR'?'bekliyor':'waiting'}</i></b></div>
            <div className="dn-flow-core"><i/><i/><i/><div><Database24Regular/><b>{fmt(42108)}</b><span>{locale==='TR'?'bugün işlenen':'processed today'}</span></div></div>
            <div className="dn-node-stack target"><small>{locale==='TR'?'HEDEFLER':'TARGETS'}</small><b>Odoo Operations<i>{locale==='TR'?'%99,84':'99.84%'}</i></b><b>SAP B1 Finance<i>{locale==='TR'?'%100':'100%'}</i></b><b>MSSQL Reporting<i>{locale==='TR'?'%99,51':'99.51%'}</i></b></div>
          </div>
          <footer><span><i className="ok"/>{locale==='TR'?'Başarılı':'Successful'} <b>{fmt(41864)}</b></span><span><i className="wait"/>{locale==='TR'?'Mutabakat':'Reconciliation'} <b>18</b></span><span><i className="fail"/>{locale==='TR'?'Karantina':'Quarantine'} <b>22</b></span><button onClick={()=>navigate('flows')}>{locale==='TR'?'Tüm akışları aç →':'Open all flows →'}</button></footer>
        </article>
        <aside className="dn-decisions">
          <header><span>{locale==='TR'?'İNCELEME BEKLEYEN':'REVIEW NEEDED'}</span><h2>{locale==='TR'?'İncelenmesi gereken farklar':'Differences Requiring Review'}</h2></header>
          {openDiscrepancies.slice(0,3).map(item=><button key={item.id} onClick={()=>setSelected(item)}><StatusBadge status={item.severity} locale={locale}/><b>{item.entity} · {item.recordKey}</b><span>{fieldLabel(item.field)}</span><i>→</i></button>)}
          <button className="dn-all" onClick={()=>navigate('reconciliation')}>{locale==='TR'?'Mutabakat çalışma alanını aç':'Open Reconciliation Workspace'} <i>→</i></button>
        </aside>
        <article className="dn-run-ledger"><header><div><span>{locale==='TR'?'BUGÜNKÜ HAREKETLER':"TODAY'S MOVEMENTS"}</span><h2>{locale==='TR'?'Son veri hareketleri':'Latest Data Movements'}</h2></div><button onClick={()=>navigate('audit')}>{locale==='TR'?'Tüm geçmiş':'Full history'} →</button></header>{state.flows.slice(0,3).map(flow=><div key={flow.id}><StatusBadge status={flow.status} locale={locale}/><b>{flow.name}</b><span>{flow.source} → {flow.target}</span><em>{flow.lastRun}</em><strong>{locale==='TR'?`%${String(flow.successRate).replace('.',',')}`:`${flow.successRate}%`}</strong></div>)}</article>
        <article className="dn-health-matrix dn-system-queues-card"><header><div><span>{locale==='TR'?'SİSTEM KUYRUKLARI':'SYSTEM QUEUES'}</span><h2>{locale==='TR'?'Kritik sistem kuyrukları':'Priority System Queues'}</h2></div><button onClick={()=>{setQueueSystem('all');navigate('queues')}}>{locale==='TR'?'Tümünü aç':'Open all'} →</button></header><div>{[...queueSummary].sort((a,b)=>b.records-a.records).slice(0,3).map(item=><button key={item.system} onClick={()=>{setQueueSystem(item.system);navigate('queues')}}><span>{item.system}</span><b>{item.records}</b><small>{item.blocked>0?`${item.blocked} ${locale==='TR'?'bloke grup':'blocked groups'}`:locale==='TR'?'Akış kontrollü':'Flow controlled'}</small></button>)}</div>{queueSummary.length>3&&<button className="dn-queue-more" onClick={()=>{setQueueSystem('all');navigate('queues')}}>+{queueSummary.length-3} {locale==='TR'?'sistem daha':'more systems'} <span>→</span></button>}</article>
      </section>
    </>
  }

  const renderQueues=()=> <>{renderHeader(locale==='TR'?'SİSTEM KUYRUĞU / OPERASYON KONTROLÜ':'SYSTEM QUEUE / OPERATION CONTROL',locale==='TR'?'Her sistemde ne bekliyor?':'What Is Waiting in Each System?',locale==='TR'?'Fatura, sipariş, stok, banka ve raporlama kayıtlarını kaynak sisteme göre ayrı ayrı inceleyin.':'Review invoices, orders, inventory, banking and reporting records separately for each source system.',<Input value={query} onChange={(_,d)=>setQuery(d.value)} placeholder={locale==='TR'?'Referans, firma veya kayıt türü ara':'Search reference, company or record type'}/>)}<section className="dn-queue-summary">{queueSummary.map(item=><button key={item.system} className={queueSystem===item.system?'active':''} onClick={()=>setQueueSystem(item.system)}><small>{item.system}</small><b>{item.records}</b><span>{locale==='TR'?'bekleyen kayıt':'waiting records'}</span>{item.blocked>0&&<em>{item.blocked} {locale==='TR'?'bloke grup':'blocked groups'}</em>}</button>)}</section><section className="dn-queue-workspace"><aside><header><span>{locale==='TR'?'SİSTEM FİLTRESİ':'SYSTEM FILTER'}</span><b>{locale==='TR'?'Sistemler':'Systems'}</b></header><button className={queueSystem==='all'?'active':''} onClick={()=>setQueueSystem('all')}><span>{locale==='TR'?'Tüm sistemler':'All systems'}</span><b>{state.pendingRecords.reduce((sum,item)=>sum+item.itemCount,0)}</b></button>{queueSummary.map(item=><button key={item.system} className={queueSystem===item.system?'active':''} onClick={()=>setQueueSystem(item.system)}><span>{item.system}</span><b>{item.records}</b></button>)}</aside><div className="dn-queue-table"><header><span>{locale==='TR'?'SİSTEM / DURUM':'SYSTEM / STATUS'}</span><span>{locale==='TR'?'KAYIT':'RECORD'}</span><span>{locale==='TR'?'ADET / TUTAR':'COUNT / AMOUNT'}</span><span>{locale==='TR'?'BEKLEME NEDENİ':'WAITING REASON'}</span><span>{locale==='TR'?'SORUMLU / SÜRE':'OWNER / AGE'}</span><span/></header>{visiblePending.map(item=><article key={item.id}><div><StatusBadge status={item.status} locale={locale}/><b>{item.system}</b></div><div data-label={locale==='TR'?'Kayıt':'Record'}><b>{item.category}</b><span>{item.reference} · {item.title}</span></div><div data-label={locale==='TR'?'Adet / tutar':'Count / amount'}><b>{unitRecords(item.itemCount)}</b><span>{item.amount?new Intl.NumberFormat(intlTag,{style:'currency',currency:item.currency||'TRY',currencyDisplay:'narrowSymbol'}).format(item.amount):'—'}</span></div><p data-label={locale==='TR'?'Bekleme nedeni':'Waiting reason'}>{item.reason}</p><div data-label={locale==='TR'?'Sorumlu':'Owner'}><b>{item.owner}</b><span>{item.ageHours} {locale==='TR'?'saattir bekliyor':item.ageHours===1?'hour waiting':'hours waiting'}</span></div><Button appearance="secondary" onClick={()=>setSelectedPending(item)}>{locale==='TR'?'İncele':'Review'} →</Button></article>)}{!visiblePending.length&&<Empty title={locale==='TR'?'Bekleyen kayıt yok':'No waiting records'} detail={locale==='TR'?'Seçili sistemde ve arama teriminde bekleyen kayıt bulunmuyor. Filtreyi genişletip tekrar bakabilirsiniz.':'No record is waiting for the selected system and search term. Widen the filter and look again.'}/>}</div></section></>

  const renderFlows=()=> <>{renderHeader(locale==='TR'?'VERİ AKIŞI / KAYNAKTAN HEDEFE':'DATA FLOW / SOURCE TO TARGET',locale==='TR'?'Sistemler arası veri akışları':'Cross-System Data Flows',locale==='TR'?'Hangi verinin hangi sistemden alınıp nereye gönderildiğini ve aktarımın sonucunu görün.':'See which data is collected from each system, where it is sent and whether the transfer succeeded.',<Input value={query} onChange={(_,d)=>setQuery(d.value)} placeholder={c.search}/>)}<section className="dn-flow-list"><header><span>{locale==='TR'?'AKIŞ':'FLOW'}</span><span>{locale==='TR'?'BAĞLANTI':'CONNECTION'}</span><span>{locale==='TR'?'SON ÇALIŞMA':'LAST RUN'}</span><span>{locale==='TR'?'SAĞLIK':'HEALTH'}</span><span/></header>{filteredFlows.map(flow=><article key={flow.id}><div><StatusBadge status={flow.status} locale={locale}/><b>{flow.name}</b><small>{flow.id.toUpperCase()} · {flow.entity}</small></div><div data-label={locale==='TR'?'Bağlantı':'Connection'}><b>{flow.source}</b><i>→</i><b>{flow.target}</b><small>{flow.mode} · {flow.schedule}</small></div><div data-label={locale==='TR'?'Son çalışma':'Last run'}><b>{flow.lastRun}</b><small>{unitRecords(flow.records)} · {flow.latency} {locale==='TR'?'sn':'s'}</small></div><div data-label={locale==='TR'?'Sağlık':'Health'}><b>{locale==='TR'?`%${String(flow.successRate).replace('.',',')}`:`${flow.successRate}%`}</b><ProgressBar value={flow.successRate/100} color={flow.status==='failed'?'error':flow.status==='warning'?'warning':'brand'}/><small>{flow.mismatches} {locale==='TR'?'sistem farkı':'system differences'}</small></div><Button appearance="secondary" icon={<Play24Regular/>} onClick={()=>runFlow(flow)}>{c.run}</Button></article>)}{!filteredFlows.length&&<Empty title={locale==='TR'?'Eşleşen veri akışı yok':'No matching data flow'} detail={locale==='TR'?'Akış adı, kaynak ya da hedef sistemde arama teriminiz geçmiyor.':'Your search term does not appear in any flow name, source or target system.'}/>}</section></>

  const renderReconciliation=()=> <>{renderHeader(locale==='TR'?'DEĞER FARKI / YAN YANA':'VALUE DIFFERENCE / SIDE BY SIDE',locale==='TR'?'Sistemler arasındaki farklar':'Differences Between Systems',locale==='TR'?'Aynı kaydın iki sistemdeki değerini yan yana görün; doğru olanı seçin.':'Compare the same record in two systems and choose the correct value.',<Input value={query} onChange={(_,d)=>setQuery(d.value)} placeholder={c.search}/>)}<section className="dn-recon-board"><header><span>{locale==='TR'?'KAYIT':'RECORD'}</span><span>{locale==='TR'?'ALAN':'FIELD'}</span><span>{locale==='TR'?'KAYNAK DEĞER':'SOURCE VALUE'}</span><span>{locale==='TR'?'HEDEF DEĞER':'TARGET VALUE'}</span><span>{locale==='TR'?'SORUMLU / DURUM':'OWNER / STATUS'}</span><span/></header>{state.discrepancies.filter(item=>`${item.recordKey} ${item.entity} ${item.field}`.toLowerCase().includes(query.toLowerCase())).map(item=><article key={item.id} className={item.status==='resolved'?'resolved':''}><div><StatusBadge status={item.severity} locale={locale}/><b>{item.recordKey}</b><small>{item.entity} · {flowById(item.flowId)?.name}</small></div><b data-label={locale==='TR'?'Alan':'Field'}>{fieldLabel(item.field)}</b><code data-label={locale==='TR'?'Kaynak değer':'Source value'}>{item.sourceValue}</code><code data-label={locale==='TR'?'Hedef değer':'Target value'}>{item.targetValue}</code><div data-label={locale==='TR'?'Sorumlu':'Owner'}><b>{item.owner}</b><StatusBadge status={item.status} locale={locale}/></div><Button appearance="subtle" onClick={()=>setSelected(item)}>{c.open} →</Button></article>)}</section></>

  const renderFailures=()=> <>{renderHeader(locale==='TR'?'BAŞARISIZ AKTARIM / GÜVENLİ TEKRAR':'FAILED TRANSFER / SAFE RETRY',locale==='TR'?'Yeniden işlenecek kayıtlar':'Records Ready to Reprocess',locale==='TR'?'Aktarılamayan kayıtların nedenini görün ve güvenli biçimde yeniden gönderin.':'See why records failed and send them again safely.',<Button appearance="primary" icon={<ArrowClockwise24Regular/>} onClick={()=>waitingFailures[0]&&retryFailure(waitingFailures[0].id)}>{locale==='TR'?'İlk bekleyen kaydı yeniden işle':'Reprocess First Waiting Record'}</Button>)}<section className="dn-failure-grid">{state.failures.map(item=>{const flow=flowById(item.flowId);return <article key={item.id} className={item.status}><header><StatusBadge status={item.status} locale={locale}/><span>{item.detectedAt}</span></header><div className="dn-error-code"><ErrorCircle24Regular/><b>{item.code}</b><small>{item.runId}</small></div><h2>{flow?.name}</h2><p>{item.message}</p><dl><div><dt>{locale==='TR'?'ETKİLENEN KAYIT':'AFFECTED RECORDS'}</dt><dd>{fmt(item.recordCount)}</dd></div><div><dt>{locale==='TR'?'DENEME':'ATTEMPTS'}</dt><dd>{item.attempts}</dd></div><div><dt>{locale==='TR'?'AKIŞ':'FLOW'}</dt><dd>{item.flowId.toUpperCase()}</dd></div></dl><Button disabled={item.status==='resolved'} appearance={item.status==='resolved'?'subtle':'primary'} icon={<ArrowClockwise24Regular/>} onClick={()=>retryFailure(item.id)}>{item.status==='resolved'?c.resolved:c.retry}</Button></article>})}</section></>

  const renderMappings=()=> <>{renderHeader(locale==='TR'?'VERİ KURALI / ALAN EŞLEMESİ':'DATA RULE / FIELD MATCH',locale==='TR'?'Veri alanı kuralları':'Data Field Rules',locale==='TR'?'Bir sistemdeki alanın diğer sistemde hangi alana karşılık geldiğini görün.':'See which field in one system matches a field in another system.')}<section className="dn-mapping-layout"><aside><span>{locale==='TR'?'VERİ AKIŞI':'DATA FLOW'}</span><h2>{locale==='TR'?'Kural kapsamı':'Rule Scope'}</h2>{state.flows.slice(0,5).map(flow=><button key={flow.id} className={mappingFlow===flow.id?'active':''} aria-pressed={mappingFlow===flow.id} onClick={()=>setMappingFlow(mappingFlow===flow.id?'':flow.id)}><Database24Regular/><b>{flow.name}</b><small>{(count=>`${count} ${locale==='TR'?'kural':count===1?'rule':'rules'}`)(state.mappings.filter(item=>item.flowId===flow.id).length)}</small></button>)}</aside><div className="dn-mapping-table"><header><span>{locale==='TR'?'KAYNAK ALAN':'SOURCE FIELD'}</span><span>{locale==='TR'?'DÖNÜŞÜM':'TRANSFORMATION'}</span><span>{locale==='TR'?'HEDEF ALAN':'TARGET FIELD'}</span><span>{locale==='TR'?'SÜRÜM':'VERSION'}</span><span>{locale==='TR'?'ZORUNLU':'REQUIRED'}</span></header>{state.mappings.filter(rule=>!mappingFlow||rule.flowId===mappingFlow).map(rule=><article key={rule.id}><code data-label={locale==='TR'?'Kaynak alan':'Source field'}>{rule.sourceField}</code><span data-label={locale==='TR'?'Dönüşüm':'Transformation'}>{rule.transform}</span><code data-label={locale==='TR'?'Hedef alan':'Target field'}>{rule.targetField}</code><b data-label={locale==='TR'?'Sürüm':'Version'}>v{rule.version}</b><Switch checked={rule.required} disabled label={rule.required?(locale==='TR'?'Evet':'Yes'):(locale==='TR'?'Hayır':'No')}/></article>)}{mappingFlow&&!state.mappings.some(rule=>rule.flowId===mappingFlow)&&<Empty title={locale==='TR'?'Bu akışta kural yok':'No rules for this flow'} detail={locale==='TR'?'Seçili veri akışı için tanımlı alan kuralı bulunmuyor.':'No field rule is defined for the selected data flow.'}/>}</div></section></>

  const renderAudit=()=> <>{renderHeader(locale==='TR'?'İŞLEM GEÇMİŞİ / KANIT':'ACTIVITY HISTORY / EVIDENCE',locale==='TR'?'Kim, neyi, ne zaman yaptı?':'Who Did What and When?',locale==='TR'?'Çalıştırma, düzeltme ve yeniden işleme adımlarının değiştirilemez geçmişi.':'An immutable history of runs, corrections and reprocessing actions.')}<section className="dn-audit"><header><span>{locale==='TR'?'ZAMAN':'TIME'}</span><span>{locale==='TR'?'KULLANICI':'USER'}</span><span>{locale==='TR'?'İŞLEM':'ACTION'}</span><span>{locale==='TR'?'KAYIT':'RECORD'}</span><span>{locale==='TR'?'AÇIKLAMA':'DETAIL'}</span></header>{state.audit.map(item=><article key={item.id}><time data-label={locale==='TR'?'Zaman':'Time'}>{item.at}</time><b data-label={locale==='TR'?'Kullanıcı':'User'}>{item.actor}</b><span><i className={item.level}/>{item.action}</span><code data-label={locale==='TR'?'Kayıt':'Record'}>{item.resource}</code><p data-label={locale==='TR'?'Açıklama':'Detail'}>{item.detail}</p></article>)}</section></>

  const content=view==='control'?renderControl():view==='queues'?renderQueues():view==='flows'?renderFlows():view==='reconciliation'?renderReconciliation():view==='failures'?renderFailures():view==='mappings'?renderMappings():renderAudit()
  return <FluentProvider theme={dengeTheme} className="dn-provider"><div className="dn-app dk">
    {notice&&<div className="dn-notice"><CheckmarkCircle24Regular/>{notice}</div>}
    <header className="dn-topbar"><button className="dn-brand" onClick={()=>navigate('control')}><i>D</i><span><b>denge</b><small>INTEGRATION CONTROL</small></span></button><div className="dn-context"><span><i/> {locale==='TR'?'Demo çalışma alanı':'Demo workspace'}</span><b>Demo Manufacturing</b><small className="dk-num">{clock}</small></div><div className="dn-tools"><button onClick={()=>setLocale(locale==='TR'?'EN':'TR')}><b>{locale}</b><span>{locale==='TR'?'EN':'TR'}</span></button><button onClick={reset}><ArrowClockwise24Regular/><span>{c.reset}</span></button></div></header>
    <main className="dn-main" key={view}><div className="dk-swap">{content}</div></main>
    <aside className="dn-right-rail"><header><span>{locale==='TR'?'ERP VERİ KONTROLÜ':'ERP DATA CONTROL'}</span><b>{locale==='TR'?'Denge çalışma alanı':'Denge Workspace'}</b></header><nav>{views.map(key=>{const Icon=navIcons[key];const count=key==='queues'?state.pendingRecords.reduce((sum,item)=>sum+item.itemCount,0):key==='reconciliation'?openDiscrepancies.length:key==='failures'?waitingFailures.length:0;return <button key={key} className={view===key?'active':''} onClick={()=>navigate(key)}><Icon/><span><b>{c[key]}</b></span>{count>0&&<i>{count}</i>}</button>})}</nav><div className="dn-rail-status"><small>{locale==='TR'?'BUGÜN İŞLENEN':'PROCESSED TODAY'}</small><b>{fmt(42108)}</b><span>{locale==='TR'?'5 canlı akış':'5 live flows'}</span></div><footer><Database24Regular/><div><b>{locale==='TR'?'Bağlantılar korumalı':'Protected connections'}</b></div></footer></aside>
    {selectedPending&&<div className="dn-inspector dn-queue-inspector"><button className="dn-inspector-close" onClick={()=>setSelectedPending(null)}><Dismiss24Regular/></button><span>{locale==='TR'?'SİSTEM KUYRUĞU / KAYIT İNCELEME':'SYSTEM QUEUE / RECORD REVIEW'}</span><h2>{selectedPending.reference}</h2><p>{selectedPending.system} · {selectedPending.category}</p><section><small>{locale==='TR'?'BEKLEYEN KAYIT':'WAITING RECORD'}</small><b>{selectedPending.title}</b><code>{unitRecords(selectedPending.itemCount)} · {selectedPending.waitingSince}</code></section><div className="dn-pending-details"><article><small>{locale==='TR'?'BEKLEME NEDENİ':'WAITING REASON'}</small><p>{selectedPending.reason}</p></article><article><small>{locale==='TR'?'SORUMLU':'OWNER'}</small><b>{selectedPending.owner}</b><span>{selectedPending.ageHours} {locale==='TR'?'saattir bekliyor':selectedPending.ageHours===1?'hour waiting':'hours waiting'}</span></article>{selectedPending.amount&&<article><small>{locale==='TR'?'TOPLAM TUTAR':'TOTAL AMOUNT'}</small><b>{new Intl.NumberFormat(intlTag,{style:'currency',currency:selectedPending.currency||'TRY',currencyDisplay:'narrowSymbol'}).format(selectedPending.amount)}</b></article>}</div><div className="dn-queue-actions"><Button appearance="primary" disabled={selectedPending.status==='review'&&selectedPending.owner==='Demo Kullanıcı'} onClick={()=>takePendingForReview(selectedPending)}>{selectedPending.status==='review'&&selectedPending.owner==='Demo Kullanıcı'?(locale==='TR'?'İncelemede':'Under Review'):(locale==='TR'?'İncelemeye al':'Take for Review')}</Button><Button appearance="secondary" onClick={()=>{const flow=flowById(selectedPending.flowId);setSelectedPending(null);setQuery(flow?.name||'');navigate('flows')}}>{locale==='TR'?'İlgili veri akışını aç':'Open Related Data Flow'}</Button></div><footer><Warning24Regular/><p>{locale==='TR'?'Kayıt incelemeye alındığında sorumluluk ve işlem zamanı değiştirilemez işlem geçmişine eklenir.':'Taking the record for review adds the owner and action time to the immutable activity history.'}</p></footer></div>}
    {selected&&<div className="dn-inspector"><button className="dn-inspector-close" onClick={()=>setSelected(null)}><Dismiss24Regular/></button><span>{locale==='TR'?'MUTABAKAT KARARI':'RECONCILIATION DECISION'}</span><h2>{selected.recordKey}</h2><p>{flowById(selected.flowId)?.name} · {selected.entity}</p><section><small>{locale==='TR'?'KARŞILAŞTIRILAN ALAN':'COMPARED FIELD'}</small><b>{fieldLabel(selected.field)}</b><code>{selected.field}</code></section><div className="dn-compare"><article><small>{locale==='TR'?'KAYNAK SİSTEM':'SOURCE SYSTEM'}</small><b>{flowById(selected.flowId)?.source}</b><code>{selected.sourceValue}</code><Button appearance="primary" onClick={()=>resolveDiscrepancy('source')}>{locale==='TR'?'Kaynak değeri uygula':'Apply Source Value'}</Button></article><article><small>{locale==='TR'?'HEDEF SİSTEM':'TARGET SYSTEM'}</small><b>{flowById(selected.flowId)?.target}</b><code>{selected.targetValue}</code><Button appearance="secondary" onClick={()=>resolveDiscrepancy('target')}>{locale==='TR'?'Hedef değeri koru':'Keep Target Value'}</Button></article></div><footer><Warning24Regular/><p>{locale==='TR'?'Karar ilgili kayda uygulanır, yeniden işleme tetiklenir ve değiştirilemez denetim izine eklenir.':'The decision is applied, reprocessing is triggered and an immutable audit event is created.'}</p></footer></div>}
  </div></FluentProvider>
}
