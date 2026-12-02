import React, { useMemo, useState } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import App from 'antd/es/app'
import Button from 'antd/es/button'
import DatePicker from 'antd/es/date-picker'
import Drawer from 'antd/es/drawer'
import Empty from 'antd/es/empty'
import Form from 'antd/es/form'
import Input from 'antd/es/input'
import InputNumber from 'antd/es/input-number'
import Modal from 'antd/es/modal'
import Progress from 'antd/es/progress'
import Select from 'antd/es/select'
import Space from 'antd/es/space'
import Table from 'antd/es/table'
import Tag from 'antd/es/tag'
import type { TableColumnsType } from 'antd'
import {
  SearchOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentFilled,
  FileImageOutlined,
  RiseOutlined,
  PlusOutlined,
  TeamOutlined,
  WarningFilled
} from '@ant-design/icons'
import { sampleUsers } from './data'
import { seedEstimates } from './discoveryData'
import { seedFieldRecords } from './fieldData'
import { projectMapPosition } from './mapPositions'
import { at, scenarioDay } from './scenarioDate'
import type { Estimate, FieldProgressRecord, FieldRecordStatus, Project, WeatherCondition } from './types'

type Locale = 'TR' | 'EN'
type FormValues = Omit<FieldProgressRecord,'id'|'code'|'date'> & {date:Dayjs}
const storageKey='kapsam-field-progress-v1'
const estimateStorageKey='kapsam-estimates-v1'
const readRecords=()=>{try{const value=localStorage.getItem(storageKey);if(!value)return seedFieldRecords;const saved=JSON.parse(value) as FieldProgressRecord[];return[...saved,...seedFieldRecords.filter(seed=>!saved.some(record=>record.id===seed.id))]}catch{return seedFieldRecords}}
const readEstimates=()=>{try{const value=localStorage.getItem(estimateStorageKey);return value?JSON.parse(value) as Estimate[]:seedEstimates}catch{return seedEstimates}}

const copy={
  TR:{title:'Saha ilerleme merkezi',description:'Günlük üretimi, kaynak kullanımını ve gecikme etkisini proje konumlarıyla birlikte yönetin.',newRecord:'Yeni saha kaydı',allProjects:'Tüm projeler',project:'Proje',date:'Tarih',workItem:'İş kalemi',zone:'Saha bölgesi',subcontractor:'Taşeron',plan:'Plan',actual:'Gerçekleşen',performance:'Performans',manpower:'İş gücü',lost:'Kayıp süre',status:'Durum',actions:'İşlemler',save:'Kaydet',cancel:'Vazgeç',edit:'Düzenle',delete:'Sil',detail:'Kayıt detayı'},
  EN:{title:'Field progress center',description:'Manage daily production, resource utilization and delay impact across project locations.',newRecord:'New Field Record',allProjects:'All Projects',project:'Project',date:'Date',workItem:'Work Item',zone:'Site Zone',subcontractor:'Subcontractor',plan:'Plan',actual:'Actual',performance:'Performance',manpower:'Workforce',lost:'Lost Time',status:'Status',actions:'Actions',save:'Save',cancel:'Cancel',edit:'Edit',delete:'Delete',detail:'Record Details'}
} as const

const statusLabel=(value:FieldRecordStatus,locale:Locale)=>locale==='TR'?value:({Taslak:'Draft',Kontrolde:'Under Review',Onaylandı:'Approved'})[value]
const weatherLabel=(value:WeatherCondition,locale:Locale)=>locale==='TR'?value:({Açık:'Clear','Parçalı Bulutlu':'Partly Cloudy',Yağmurlu:'Rainy',Rüzgarlı:'Windy'})[value]
const disciplineLabel=(value:string,locale:Locale)=>locale==='TR'?value:({Betonarme:'Reinforced Concrete',Çelik:'Structural Steel',Mekanik:'Mechanical',Elektrik:'Electrical',Cephe:'Façade','İnce İşler':'Finishes',Zemin:'Ground Improvement',Altyapı:'Infrastructure',Prefabrik:'Precast'} as Record<string,string>)[value]||value
const unitLabel=(value:string,locale:Locale)=>locale==='TR'?value:({adet:'pcs','m²':'m²','m³':'m³',mtül:'linear m',ton:'tonne',set:'set',takım:'set'} as Record<string,string>)[value]||value
const projectEnglish:Record<string,{name:string;contractor:string}>={
  'prj-marmara':{name:'Demo Manufacturing Campus',contractor:'Demo Construction JV A'},
  'prj-baskent':{name:'Demo Mixed-Use Center',contractor:'Demo Projects Group'},
  'prj-ege':{name:'Demo Logistics Hub',contractor:'Demo Industrial Construction B'},
  'prj-bursa':{name:'Demo Technology Manufacturing Center',contractor:'Demo Industrial Projects'},
  'prj-antalya':{name:'Demo Healthcare Campus',contractor:'Demo Project JV B'},
  'prj-adana':{name:'Demo Food Processing Plant',contractor:'Demo Industrial Construction'},
  'prj-samsun':{name:'Demo Port Storage Terminal',contractor:'Demo Terminal Construction'},
  'prj-gaziantep':{name:'Demo Energy Conversion Plant',contractor:'Demo Energy Systems'}
}
const fieldEnglish:Record<string,Partial<FieldProgressRecord>>={
  'fld-001':{zone:'Production Hall · Grids A–D',discipline:'Reinforced Concrete',workItem:'C35/45 column and shear-wall concrete',subcontractor:'Demo Construction JV A',delayReason:'Concrete pump hose replacement',note:'Vibration control was repeated on shear wall C/12.'},
  'fld-002':{zone:'Energy Center',discipline:'Mechanical',workItem:'Fire main collector installation',subcontractor:'Demo Mechanical',note:'140 linear meters of pipework were released for pressure testing.'},
  'fld-003':{zone:'Production Hall · Grids E–H',discipline:'Structural Steel',workItem:'S355 primary steel column erection',subcontractor:'Demo Steel Systems',delayReason:'Wind limit for crane operations',note:'The night shift suspended lifting operations at 02:15.'},
  'fld-004':{zone:'Block B · Floors 6–9',discipline:'Façade',workItem:'Laminated façade glass installation',subcontractor:'Demo Façade',note:'B8 north elevation completed; silicone quality inspection remains open.'},
  'fld-005':{zone:'Block A · Typical floor',discipline:'Finishes',workItem:'Gypsum plaster application',subcontractor:'Demo Projects Group',delayReason:'Delay in floor-level material distribution',note:'The 12th-floor east corridor was carried over to the next shift.'},
  'fld-006':{zone:'Common Area · Parking P2',discipline:'Electrical',workItem:'Cable tray installation',subcontractor:'Demo Projects Group',note:'P2 fire-zone crossings were installed to revision R03.'},
  'fld-007':{zone:'Cross-dock · Grids C–F',discipline:'Precast',workItem:'Prestressed roof beam erection',subcontractor:'Demo Precast',delayReason:'Mobile crane capacity and wind constraint',note:'The tandem lift plan will be revised for the remaining three beams.'},
  'fld-008':{zone:'Warehouse 1 · Ground works',discipline:'Ground Improvement',workItem:'Jet-grout column installation',subcontractor:'Demo Ground Engineering',delayReason:'Rainfall and cement silo feed failure',note:'Core sampling was scheduled for columns JG-681–684.'},
  'fld-009':{zone:'Site Perimeter · South line',discipline:'Infrastructure',workItem:'Stormwater collector line',subcontractor:'Demo Industrial Construction B',delayReason:'Existing utility conflict',note:'Manhole R18 elevation was raised by 12 cm through a field revision.'},
  'fld-010':{zone:'Clean Manufacturing · Zone T2',discipline:'Mechanical',workItem:'Process cooling ring-main installation',subcontractor:'Demo Mechanical',delayReason:'Repeat weld-preparation quality check',note:'Branch T2-14 was released for pressure testing.'},
  'fld-011':{zone:'Main Block · Operating Theatre Floor',discipline:'Mechanical',workItem:'Medical gas copper pipe installation',subcontractor:'Demo Project JV B',delayReason:'Ceiling coordination approval pending',note:'A field decision was opened for sprinkler and medical-gas clashes in three rooms.'},
  'fld-012':{zone:'Packaging Hall · P1',discipline:'Ground Improvement',workItem:'Hygienic epoxy floor preparation',subcontractor:'Demo Industrial Construction',note:'Moisture readings were compliant; primer application was completed in P1 west zone.'},
  'fld-013':{zone:'Conveyor Gallery · G4',discipline:'Structural Steel',workItem:'Gallery steel truss erection',subcontractor:'Demo Precast',delayReason:'Quayside wind speed exceeded the lifting limit',note:'Second-shift lifting was cancelled and the critical crane reservation will be revised.'},
  'fld-014':{zone:'Energy Center · Boiler Foundation',discipline:'Reinforced Concrete',workItem:'Waste-heat boiler equipment foundation',subcontractor:'Demo Energy Systems',delayReason:'Anchor-template survey verification',note:'Boiler-2 anchor axes were reverified with a total station.'}
}
const localRecord=(record:FieldProgressRecord,locale:Locale)=>locale==='EN'?{...record,...fieldEnglish[record.id]}:record
const projectName=(project:Project|undefined,locale:Locale)=>project?(locale==='EN'?(projectEnglish[project.id]?.name||project.name):project.name):'—'
const projectContractor=(project:Project|undefined,locale:Locale)=>project?(locale==='EN'?(projectEnglish[project.id]?.contractor||project.contractor):project.contractor):'—'
const formatDate=(value:string,locale:Locale)=>new Intl.DateTimeFormat(locale==='TR'?'tr-TR':'en-GB').format(new Date(`${value}T00:00:00`))
const formatNumber=(value:number,locale:Locale)=>new Intl.NumberFormat(locale==='TR'?'tr-TR':'en-US',{maximumFractionDigits:1}).format(value)
const performanceOf=(record:FieldProgressRecord)=>record.plannedQuantity>0?Math.round(record.actualQuantity/record.plannedQuantity*100):0
const statusClass=(value:FieldRecordStatus)=>value==='Onaylandı'?'approved':value==='Kontrolde'?'review':'draft'

export function FieldProgressWorkspace({projects,locale}:{projects:Project[];locale:Locale}){
  const {message,modal}=App.useApp()
  const [form]=Form.useForm<FormValues>()
  const [records,setRecords]=useState<FieldProgressRecord[]>(readRecords)
  const [projectFilter,setProjectFilter]=useState<string>('all')
  const [selectedProjectId,setSelectedProjectId]=useState(projects[0]?.id||'')
  const [statusFilter,setStatusFilter]=useState<FieldRecordStatus|'all'>('all')
  const [query,setQuery]=useState('')
  const [drawerOpen,setDrawerOpen]=useState(false)
  const [editing,setEditing]=useState<FieldProgressRecord|null>(null)
  const [detail,setDetail]=useState<FieldProgressRecord|null>(null)
  const shownDetail=detail?localRecord(detail,locale):null
  const estimates=useMemo(readEstimates,[records.length])
  const c=copy[locale]
  const normalized=query.trim().toLocaleLowerCase(locale==='TR'?'tr-TR':'en-US')
  const filtered=records.filter(record=>{const shown=localRecord(record,locale);return(projectFilter==='all'||record.projectId===projectFilter)&&(statusFilter==='all'||record.status===statusFilter)&&(!normalized||`${record.code} ${shown.workItem} ${shown.zone} ${shown.subcontractor}`.toLocaleLowerCase(locale==='TR'?'tr-TR':'en-US').includes(normalized))}).sort((a,b)=>b.date.localeCompare(a.date)||b.code.localeCompare(a.code))
  const selectedProject=projects.find(project=>project.id===selectedProjectId)||projects[0]
  const selectedRecords=records.filter(record=>record.projectId===selectedProject?.id)
  const selectedAverage=selectedRecords.length?Math.round(selectedRecords.reduce((sum,item)=>sum+performanceOf(item),0)/selectedRecords.length):0
  const selectedManpower=selectedRecords.slice(0,3).reduce((sum,item)=>sum+item.manpower,0)
  const selectedLost=selectedRecords.reduce((sum,item)=>sum+item.lostHours,0)
  const selectedAttention=selectedRecords.filter(item=>performanceOf(item)<90||item.lostHours>=3).length
  const scenarioToday=at('2026-08-12')
  const todayRecords=records.filter(record=>record.date===scenarioToday)
  const todayPlan=todayRecords.reduce((sum,record)=>sum+record.plannedQuantity,0)
  const todayActual=todayRecords.reduce((sum,record)=>sum+record.actualQuantity,0)
  const todayPerformance=todayPlan?Math.round(todayActual/todayPlan*100):0
  const totalManpower=todayRecords.reduce((sum,record)=>sum+record.manpower,0)
  const totalLost=todayRecords.reduce((sum,record)=>sum+record.lostHours,0)
  const delayed=todayRecords.filter(record=>performanceOf(record)<90||record.lostHours>=3).length
  const watchedProjectId=Form.useWatch('projectId',form)
  const projectEstimateItems=(id:string)=>{
    const latest=estimates.filter(estimate=>estimate.projectId===id).sort((a,b)=>b.revision-a.revision)[0]
    return (latest?.nodes||[]).filter(node=>node.kind==='item')
  }
  const persist=(next:FieldProgressRecord[])=>{setRecords(next);localStorage.setItem(storageKey,JSON.stringify(next))}
  const openCreate=()=>{setEditing(null);form.resetFields();form.setFieldsValue({projectId:selectedProject?.id||projects[0]?.id,date:dayjs(scenarioToday),shift:'Gündüz',status:'Taslak',weather:'Açık',plannedQuantity:1,actualQuantity:0,cumulativeQuantity:0,totalQuantity:1,unit:'adet',manpower:1,equipmentHours:0,lostHours:0,createdBy:sampleUsers[1].name} as FormValues);setDrawerOpen(true)}
  const openEdit=(record:FieldProgressRecord)=>{if(record.status==='Onaylandı'){message.warning(locale==='TR'?'Onaylanan kayıt düzenlenemez. Denetim izi korunuyor.':'Approved records are locked to preserve the audit trail.');return}setEditing(record);form.setFieldsValue({...record,date:dayjs(record.date)});setDrawerOpen(true)}
  const save=(values:FormValues)=>{
    const record:FieldProgressRecord={...values,id:editing?.id||`fld-${Date.now()}`,code:editing?.code||`SGR-${(values.date as Dayjs).format('YYMMDD')}-${String(records.length+1).padStart(2,'0')}`,date:(values.date as Dayjs).format('YYYY-MM-DD')}
    persist(editing?records.map(item=>item.id===editing.id?record:item):[record,...records]);setSelectedProjectId(record.projectId);setDrawerOpen(false);message.success(locale==='TR'?'Saha ilerleme kaydı kaydedildi.':'Field progress record saved.')
  }
  const remove=(record:FieldProgressRecord)=>{if(record.status!=='Taslak'){message.warning(locale==='TR'?'Yalnızca taslak kayıtlar silinebilir.':'Only draft records can be deleted.');return}modal.confirm({title:locale==='TR'?`${record.code} silinsin mi?`:`Delete ${record.code}?`,okText:c.delete,okButtonProps:{danger:true},cancelText:c.cancel,onOk:()=>persist(records.filter(item=>item.id!==record.id))})}
  const changeStatus=(record:FieldProgressRecord,status:FieldRecordStatus)=>{const updated={...record,status};persist(records.map(item=>item.id===record.id?updated:item));setDetail(current=>current?.id===record.id?updated:current);message.success(locale==='TR'?'Kayıt durumu güncellendi.':'Record status updated.')}

  const columns:TableColumnsType<FieldProgressRecord>=[
    {title:c.workItem,key:'work',render:(_,record)=>{const shown=localRecord(record,locale);return <button className="kps-field-name" onClick={()=>setDetail(record)}><b>{shown.workItem}</b><span>{record.code} · {shown.zone}</span></button>}},
    {title:c.project,key:'project',width:170,render:(_,record)=>{const shown=localRecord(record,locale);return <span>{projectName(projects.find(project=>project.id===record.projectId),locale)}<small className="kps-cell-sub">{shown.subcontractor}</small></span>}},
    {title:c.date,dataIndex:'date',width:104,align:'right',render:value=>formatDate(value,locale)},
    {title:c.performance,key:'performance',width:150,render:(_,record)=><div className="kps-field-performance"><Progress percent={Math.min(performanceOf(record),100)} showInfo={false} strokeColor={performanceOf(record)>=100?'#2b6f69':performanceOf(record)>=90?'#b2843f':'#a94e45'}/><b>{performanceOf(record)}%</b></div>},
    {title:c.actual,key:'quantity',width:150,align:'right',render:(_,record)=><b>{formatNumber(record.actualQuantity,locale)} / {formatNumber(record.plannedQuantity,locale)} {unitLabel(record.unit,locale)}</b>},
    {title:c.manpower,dataIndex:'manpower',width:84,align:'right'},
    {title:c.lost,key:'lost',width:92,align:'right',render:(_,record)=><span className={record.lostHours>=3?'kps-field-lost':''}>{formatNumber(record.lostHours,locale)} {locale==='TR'?'sa':'h'}</span>},
    {title:c.status,dataIndex:'status',width:112,render:value=><Tag className={`kps-field-status ${statusClass(value)}`}>{statusLabel(value,locale)}</Tag>},
    {title:'',key:'actions',fixed:'right',width:88,render:(_,record)=><Space size={0}><Button type="text" disabled={record.status==='Onaylandı'} icon={<EditOutlined/>} aria-label={c.edit} onClick={()=>openEdit(record)}/><Button type="text" danger disabled={record.status!=='Taslak'} icon={<DeleteOutlined/>} aria-label={c.delete} onClick={()=>remove(record)}/></Space>}
  ]

  return <div className="kps-module-page kps-field-workspace">
    <div className="kps-page-heading compact"><div><span>FIELD OPERATIONS / DAILY PRODUCTION</span><h1>{c.title}</h1><p>{c.description}</p></div><Button type="primary" icon={<PlusOutlined/>} onClick={openCreate}>{c.newRecord}</Button></div>
    <section className="kps-field-kpis"><article><RiseOutlined/><span>{locale==='TR'?'Bugünün üretim performansı':'Today’s production performance'}</span><b>{todayPerformance}%</b><Progress percent={Math.min(todayPerformance,100)} showInfo={false}/><small>{todayRecords.length} {locale==='TR'?'saha kaydı':'field records'}</small></article><article><TeamOutlined/><span>{locale==='TR'?'Sahadaki iş gücü':'Workforce on site'}</span><b>{totalManpower}</b><small>{locale==='TR'?'günlük toplam kişi':'people reported today'}</small></article><article><ClockCircleOutlined/><span>{locale==='TR'?'Kayıp çalışma süresi':'Lost working time'}</span><b>{formatNumber(totalLost,locale)} <small>{locale==='TR'?'saat':'hours'}</small></b><small>{locale==='TR'?'neden analizi kayıtlı':'with documented causes'}</small></article><article className={delayed?'attention':''}><WarningFilled/><span>{locale==='TR'?'Müdahale gereken':'Requires intervention'}</span><b>{delayed}</b><small>{locale==='TR'?'kritik üretim kaydı':'critical production records'}</small></article></section>
    <section className="kps-field-command">
      <div data-stamp={`LIVE SITE CONTROL / ${scenarioDay()}`}>
        <span>PROJECT LOCATION CONTROL</span>
        <h2>{locale==='TR'?'Türkiye saha operasyonları':'Türkiye field operations'}</h2>
        <p>{locale==='TR'?'İl sınırları üzerindeki canlı saha noktaları; üretim ritmi, ekip yoğunluğu ve açık karar sinyallerini aynı görünümde birleştirir.':'Live site points over provincial boundaries combine production rhythm, crew density and pending-decision signals.'}</p>
        <div className="kps-field-network"><span><b>{projects.length}</b>{locale==='TR'?'aktif saha':'active sites'}</span><span><b>{records.length}</b>{locale==='TR'?'ilerleme kaydı':'progress records'}</span><span><b>{projects.filter(project=>project.health==='Kritik').length}</b>{locale==='TR'?'kritik proje':'critical projects'}</span></div>
      </div>
      <div className="kps-field-map">
        <div className="kps-field-map-key"><span><i></i>{locale==='TR'?'Normal':'On Track'}</span><span><i className="watch"></i>{locale==='TR'?'Dikkat':'Watch'}</span><span><i className="critical"></i>{locale==='TR'?'Kritik':'Critical'}</span></div>
        <div className="kps-field-map-canvas">
          <div className="kps-field-real-map"><img src="/assets/maps/turkey-provinces.svg" alt=""/></div>
          {projects.map((project,index)=>{const position=projectMapPosition(project);const projectRecords=records.filter(record=>record.projectId===project.id);const performance=projectRecords.length?Math.round(projectRecords.reduce((sum,item)=>sum+performanceOf(item),0)/projectRecords.length):0;return <button key={project.id} type="button" className={`${project.health.toLocaleLowerCase('tr-TR')} ${selectedProject?.id===project.id?'active':''}`} style={{left:`${position.left}%`,top:`${position.top}%`,'--pin-order':index} as React.CSSProperties} onMouseEnter={()=>setSelectedProjectId(project.id)} onFocus={()=>setSelectedProjectId(project.id)} onClick={()=>setSelectedProjectId(project.id)} aria-label={projectName(project,locale)}><i></i><span><b>{project.city}</b><small>{performance}% {locale==='TR'?'üretim':'production'} · {projectRecords.length} {locale==='TR'?'kayıt':'records'}</small><em>{project.openRisks} {locale==='TR'?'açık risk':'open risks'}</em></span></button>})}
        </div>
        {selectedProject&&<div key={`notice-${selectedProject.id}`} className={`kps-field-map-notice ${selectedProject.openRisks>3?'attention':''}`}><WarningFilled/><span><b>{selectedProject.openRisks>3?(locale==='TR'?'Saha kararı bekleniyor':'Field decision required'):(locale==='TR'?'Saha akışı izleniyor':'Field flow monitored')}</b><small>{projectName(selectedProject,locale)} · {selectedAttention} {locale==='TR'?'müdahale sinyali':'intervention signals'}</small></span></div>}
      </div>
      <aside>{selectedProject&&<div key={`summary-${selectedProject.id}`} className="kps-field-side-content"><header><span>{selectedProject.code} · {selectedProject.city}</span><h3>{projectName(selectedProject,locale)}</h3><p>{selectedProject.district} · {projectContractor(selectedProject,locale)}</p></header><div className="kps-field-project-progress"><span>{locale==='TR'?'Genel fiziksel ilerleme':'Overall physical progress'}<b>{selectedProject.physicalProgress}%</b></span><Progress percent={selectedProject.physicalProgress} showInfo={false}/></div><dl><div><dt>{locale==='TR'?'Güncel kayıt':'Recent records'}</dt><dd>{selectedRecords.length}</dd></div><div><dt>{locale==='TR'?'Ort. üretim':'Avg. production'}</dt><dd>{selectedAverage}%</dd></div><div><dt>{locale==='TR'?'Kayıp saat':'Lost hours'}</dt><dd>{formatNumber(selectedLost,locale)}</dd></div><div><dt>{locale==='TR'?'Aktif ekip':'Active crew'}</dt><dd>{selectedManpower}</dd></div><div><dt>{locale==='TR'?'Karar sinyali':'Decision signals'}</dt><dd>{selectedAttention}</dd></div><div><dt>{locale==='TR'?'Açık risk':'Open risks'}</dt><dd>{selectedProject.openRisks}</dd></div></dl><div className="kps-field-recent">{[...selectedRecords].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).map(record=>{const shown=localRecord(record,locale);return <button key={record.id} onClick={()=>setDetail(record)}><i className={performanceOf(record)<90?'risk':''}></i><span><b>{shown.workItem}</b><small>{formatDate(record.date,locale)} · {shown.zone}</small></span><strong>{performanceOf(record)}%</strong></button>})}</div></div>}</aside>
    </section>
    <section className="kps-field-register"><div className="kps-field-toolbar"><Input prefix={<SearchOutlined />} value={query} onChange={event=>setQuery(event.target.value)} allowClear placeholder={locale==='TR'?'İş kalemi, saha, taşeron veya kayıt kodu ara':'Search work item, zone, subcontractor or record code'}/><Select value={projectFilter} onChange={setProjectFilter} options={[{value:'all',label:c.allProjects},...projects.map(project=>({value:project.id,label:projectName(project,locale)}))]}/><Select value={statusFilter} onChange={setStatusFilter} options={[{value:'all',label:locale==='TR'?'Tüm durumlar':'All Statuses'},...(['Taslak','Kontrolde','Onaylandı'] as FieldRecordStatus[]).map(value=>({value,label:statusLabel(value,locale)}))]}/><span>{filtered.length} {locale==='TR'?'kayıt':'records'}</span></div><Table rowKey="id" columns={columns} dataSource={filtered} pagination={{pageSize:7,showSizeChanger:false}} scroll={{x:1100}} locale={{emptyText:<Empty/>}}/></section>

    <Drawer open={drawerOpen} onClose={()=>setDrawerOpen(false)} width={780} className="kps-project-drawer kps-field-editor" destroyOnClose title={<div><span>DAILY FIELD RECORD</span><b>{editing?c.edit:c.newRecord}</b></div>} extra={<Space><Button onClick={()=>setDrawerOpen(false)}>{c.cancel}</Button><Button type="primary" onClick={()=>form.submit()}>{c.save}</Button></Space>}><Form form={form} layout="vertical" requiredMark="optional" onFinish={save}>
      <div className="kps-form-section"><span>01 / LOCATION & RESPONSIBILITY</span><p>{locale==='TR'?'Kaydın proje, vardiya ve sorumlu ekip bağlamı.':'Project, shift and responsible team context for the record.'}</p></div><div className="kps-form-grid"><Form.Item name="projectId" label={c.project} rules={[{required:true}]}><Select options={projects.map(project=>({value:project.id,label:`${project.code} · ${projectName(project,locale)}`}))}/></Form.Item><Form.Item name="date" label={c.date} rules={[{required:true}]}><DatePicker format="DD.MM.YYYY"/></Form.Item></div><div className="kps-form-grid"><Form.Item name="shift" label={locale==='TR'?'Vardiya':'Shift'}><Select options={[{value:'Gündüz',label:locale==='TR'?'Gündüz':'Day'},{value:'Gece',label:locale==='TR'?'Gece':'Night'}]}/></Form.Item><Form.Item name="createdBy" label={locale==='TR'?'Kaydı hazırlayan':'Prepared by'}><Select options={sampleUsers.map(user=>({value:user.name,label:user.name}))}/></Form.Item></div><div className="kps-form-grid"><Form.Item name="zone" label={c.zone} rules={[{required:true}]}><Input/></Form.Item><Form.Item name="discipline" label={locale==='TR'?'Disiplin':'Discipline'} rules={[{required:true}]}><Select options={['Betonarme','Çelik','Mekanik','Elektrik','Cephe','İnce İşler','Zemin','Altyapı','Prefabrik'].map(value=>({value,label:disciplineLabel(value,locale)}))}/></Form.Item></div><Form.Item name="subcontractor" label={c.subcontractor} rules={[{required:true}]}><Input/></Form.Item>
      <div className="kps-form-section"><span>02 / PRODUCTION MEASUREMENT</span><p>{locale==='TR'?'Keşif bağlantısı opsiyoneldir; bağımsız saha kalemi de oluşturulabilir.':'Estimate linkage is optional; a standalone field activity can also be recorded.'}</p></div><Form.Item name="estimateNodeId" label={locale==='TR'?'Keşif kalemi bağlantısı':'Estimate item link'}><Select allowClear showSearch options={projectEstimateItems(watchedProjectId||selectedProject?.id||'').map(node=>({value:node.id,label:`${node.code} · ${node.name}`}))} onChange={value=>{const node=projectEstimateItems(watchedProjectId||'').find(item=>item.id===value);if(node)form.setFieldsValue({workItem:node.name,unit:node.unit||'adet',totalQuantity:node.quantity||1} as Partial<FormValues>)}}/></Form.Item><Form.Item name="workItem" label={c.workItem} rules={[{required:true}]}><Input/></Form.Item><div className="kps-field-quantity-grid"><Form.Item name="plannedQuantity" label={locale==='TR'?'Günlük plan':'Daily plan'} rules={[{required:true}]}><InputNumber min={0}/></Form.Item><Form.Item name="actualQuantity" label={locale==='TR'?'Günlük gerçekleşen':'Daily actual'} rules={[{required:true}]}><InputNumber min={0}/></Form.Item><Form.Item name="cumulativeQuantity" label={locale==='TR'?'Kümülatif gerçekleşen':'Cumulative actual'} rules={[{required:true}]}><InputNumber min={0}/></Form.Item><Form.Item name="totalQuantity" label={locale==='TR'?'Toplam kapsam':'Total scope'} rules={[{required:true}]}><InputNumber min={0.001}/></Form.Item><Form.Item name="unit" label={locale==='TR'?'Birim':'Unit'} rules={[{required:true}]}><Select options={['adet','m²','m³','mtül','ton','set','takım'].map(value=>({value,label:value}))}/></Form.Item></div>
      <div className="kps-form-section"><span>03 / RESOURCES & CONSTRAINTS</span><p>{locale==='TR'?'Üretimi etkileyen kaynak, hava ve kayıp süre bilgisini kaydedin.':'Record resources, weather and lost time affecting production.'}</p></div><div className="kps-field-resource-grid"><Form.Item name="manpower" label={c.manpower} rules={[{required:true}]}><InputNumber min={0}/></Form.Item><Form.Item name="equipmentHours" label={locale==='TR'?'Ekipman saati':'Equipment hours'}><InputNumber min={0}/></Form.Item><Form.Item name="weather" label={locale==='TR'?'Hava':'Weather'}><Select options={(['Açık','Parçalı Bulutlu','Yağmurlu','Rüzgarlı'] as WeatherCondition[]).map(value=>({value,label:weatherLabel(value,locale)}))}/></Form.Item><Form.Item name="lostHours" label={locale==='TR'?'Kayıp saat':'Lost hours'}><InputNumber min={0}/></Form.Item></div><Form.Item name="delayReason" label={locale==='TR'?'Gecikme / kayıp nedeni':'Delay / loss reason'}><Input/></Form.Item><Form.Item name="note" label={locale==='TR'?'Günlük saha notu':'Daily field note'} rules={[{required:true}]}><Input.TextArea rows={3} maxLength={600} showCount/></Form.Item><Form.Item name="documentRef" label={locale==='TR'?'Fotoğraf / doküman referansı':'Photo / document reference'}><Input prefix={<FileImageOutlined/>}/></Form.Item><Form.Item name="status" label={c.status}><Select options={(['Taslak','Kontrolde'] as FieldRecordStatus[]).map(value=>({value,label:statusLabel(value,locale)}))}/></Form.Item>
    </Form></Drawer>

    <Modal open={!!detail} onCancel={()=>setDetail(null)} footer={detail?<Space><Button disabled={detail.status==='Onaylandı'} onClick={()=>openEdit(detail)}>{c.edit}</Button>{detail.status==='Taslak'&&<Button type="primary" onClick={()=>changeStatus(detail,'Kontrolde')}>{locale==='TR'?'Kontrole gönder':'Submit for Review'}</Button>}{detail.status==='Kontrolde'&&<Button type="primary" icon={<CheckCircleFilled/>} onClick={()=>changeStatus(detail,'Onaylandı')}>{locale==='TR'?'Kaydı onayla':'Approve Record'}</Button>}</Space>:null} width={850} title={c.detail} className="kps-field-modal">{detail&&shownDetail&&<div className="kps-field-detail"><header><div><span>{detail.code} · {formatDate(detail.date,locale)}</span><h2>{shownDetail.workItem}</h2><p><EnvironmentFilled/> {shownDetail.zone} · {projectName(projects.find(project=>project.id===detail.projectId),locale)}</p></div><Tag className={`kps-field-status ${statusClass(detail.status)}`}>{statusLabel(detail.status,locale)}</Tag></header><section className="kps-field-detail-score"><div><span>{c.performance}</span><b>{performanceOf(detail)}%</b><Progress type="circle" percent={Math.min(performanceOf(detail),100)} size={86} showInfo={false} strokeColor={performanceOf(detail)>=100?'#2b6f69':'#b2843f'}/></div><dl><div><dt>{c.plan}</dt><dd>{formatNumber(detail.plannedQuantity,locale)} {unitLabel(detail.unit,locale)}</dd></div><div><dt>{c.actual}</dt><dd>{formatNumber(detail.actualQuantity,locale)} {unitLabel(detail.unit,locale)}</dd></div><div><dt>{locale==='TR'?'Kümülatif / kapsam':'Cumulative / scope'}</dt><dd>{formatNumber(detail.cumulativeQuantity,locale)} / {formatNumber(detail.totalQuantity,locale)} {unitLabel(detail.unit,locale)}</dd></div><div><dt>{c.manpower}</dt><dd>{detail.manpower}</dd></div><div><dt>{locale==='TR'?'Ekipman':'Equipment'}</dt><dd>{formatNumber(detail.equipmentHours,locale)} {locale==='TR'?'saat':'hours'}</dd></div><div><dt>{locale==='TR'?'Hava':'Weather'}</dt><dd>{weatherLabel(detail.weather,locale)}</dd></div></dl></section>{shownDetail.delayReason&&<section className="kps-field-delay"><WarningFilled/><div><span>{locale==='TR'?'KAYIP SÜRE NEDENİ':'LOST TIME CAUSE'} · {formatNumber(detail.lostHours,locale)} {locale==='TR'?'saat':'hours'}</span><p>{shownDetail.delayReason}</p></div></section>}<section className="kps-field-note"><span>{locale==='TR'?'SAHA NOTU':'FIELD NOTE'}</span><p>{shownDetail.note}</p><small>{shownDetail.subcontractor} · {detail.createdBy}{detail.documentRef?` · ${detail.documentRef}`:''}</small></section></div>}</Modal>
  </div>
}
