import React, { useMemo, useState } from 'react'
import Button from 'antd/es/button'
import Dropdown from 'antd/es/dropdown'
import Progress from 'antd/es/progress'
import Select from 'antd/es/select'
import Table from 'antd/es/table'
import Tag from 'antd/es/tag'
import type { MenuProps, TableColumnsType } from 'antd'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  FundOutlined,
  WarningFilled
} from '@ant-design/icons'
import { seedFieldRecords } from './fieldData'
import { seedOrders, seedRequisitions } from './procurementData'
import { costPackages, monthlyProgress, type CostPackage, type MonthlyProgressPoint } from './reportData'
import type { FieldProgressRecord, Project, PurchaseOrder, Requisition } from './types'
import { scenarioDay } from './scenarioDate'

type Locale='TR'|'EN'
type Period='last3'|'last6'|'ytd'
interface ProcurementStore {requisitions:Requisition[];offers:unknown[];orders:PurchaseOrder[]}
const fieldStorageKey='kapsam-field-progress-v1'
const procurementStorageKey='kapsam-procurement-v2'
const readField=()=>{try{const value=localStorage.getItem(fieldStorageKey);return value?JSON.parse(value) as FieldProgressRecord[]:seedFieldRecords}catch{return seedFieldRecords}}
const readProcurement=():ProcurementStore=>{try{const value=localStorage.getItem(procurementStorageKey);return value?JSON.parse(value) as ProcurementStore:{requisitions:seedRequisitions,offers:[],orders:seedOrders}}catch{return {requisitions:seedRequisitions,offers:[],orders:seedOrders}}}
const copy={
  TR:{title:'İlerleme ve maliyet kontrolü',description:'Plan, gerçekleşen, kazanılmış değer ve taahhüt verilerini aynı karar görünümünde analiz edin.',project:'Proje',allProjects:'Tüm projeler',period:'Dönem',last3:'Son 3 ay',last6:'Son 6 ay',ytd:'Yıl başından bugüne',export:'Veriyi dışa aktar',budget:'Onaylı bütçe',forecast:'Tamamlanma tahmini',variance:'Tahmini sapma',physical:'Fiziksel ilerleme',cost:'Maliyet ilerlemesi',schedule:'Zaman performansı',costIndex:'Maliyet performansı',curve:'Planlanan ve gerçekleşen S-eğrisi',portfolio:'Proje performans matrisi',packages:'İş paketi maliyet görünümü',actions:'Yönetim aksiyonları'},
  EN:{title:'Progress & cost control',description:'Analyze plan, actual, earned value and commitments within one management decision view.',project:'Project',allProjects:'All Projects',period:'Period',last3:'Last 3 Months',last6:'Last 6 Months',ytd:'Year to Date',export:'Export Data',budget:'Approved Budget',forecast:'Estimate at Completion',variance:'Forecast Variance',physical:'Physical Progress',cost:'Cost Progress',schedule:'Schedule Performance',costIndex:'Cost Performance',curve:'Planned vs. Actual S-Curve',portfolio:'Project Performance Matrix',packages:'Work Package Cost View',actions:'Management Actions'}
} as const
const projectEnglish:Record<string,string>={'prj-marmara':'Demo Manufacturing Campus','prj-baskent':'Demo Mixed-Use Center','prj-ege':'Demo Logistics Hub'}
const packageEnglish:Record<string,string>={'Betonarme İşleri':'Reinforced Concrete','Çelik Konstrüksiyon':'Structural Steel','Mekanik Sistemler':'Mechanical Systems','Elektrik ve Otomasyon':'Electrical & Automation','Mimari ve Çevre İşleri':'Architectural & External Works','Kaba Yapı':'Structural Works','Cephe Sistemleri':'Façade Systems','MEP İşleri':'MEP Works','İnce İşler':'Finishes','Peyzaj ve Altyapı':'Landscape & Infrastructure','Zemin İyileştirme':'Ground Improvement','Prefabrik Yapı':'Precast Structure','Saha Altyapısı':'Site Infrastructure','Mekanik ve Yangın':'Mechanical & Fire','İdari Bina ve Çevre':'Administration & External Works'}
const projectName=(project:Project,locale:Locale)=>locale==='EN'?(projectEnglish[project.id]||project.name):project.name
const packageName=(name:string,locale:Locale)=>locale==='EN'?(packageEnglish[name]||name):name
const money=(value:number,locale:Locale,compact=false)=>new Intl.NumberFormat(locale==='TR'?'tr-TR':'en-US',{style:'currency',currency:'TRY',notation:compact?'compact':'standard',maximumFractionDigits:compact?1:0}).format(value)
const percent=(value:number,locale:Locale)=>new Intl.NumberFormat(locale==='TR'?'tr-TR':'en-US',{minimumFractionDigits:1,maximumFractionDigits:1}).format(value)
const monthLabel=(month:string,locale:Locale)=>new Intl.DateTimeFormat(locale==='TR'?'tr-TR':'en-US',{month:'short'}).format(new Date(`${month}-01T00:00:00`)).replace('.','')
const csvCell=(value:string|number)=>`"${String(value).replace(/"/g,'""')}"`

function CurveChart({points,locale}:{points:MonthlyProgressPoint[];locale:Locale}){
  const width=760,height=230,padX=42,padY=24,chartW=width-padX*2,chartH=height-padY*2
  const point=(value:number,index:number)=>`${padX+(points.length===1?0:index/(points.length-1))*chartW},${height-padY-(value/100)*chartH}`
  const planned=points.map((item,index)=>point(item.planned,index)).join(' ')
  const actual=points.map((item,index)=>point(item.actual,index)).join(' ')
  const area=`${padX},${height-padY} ${actual} ${padX+chartW},${height-padY}`
  return <div className="kps-report-curve"><div className="kps-report-chart-head"><div><span>PROGRESS BASELINE</span><h3>{locale==='TR'?'Kümülatif ilerleme eğrisi':'Cumulative progress curve'}</h3></div><div className="kps-report-legend"><span><i className="plan"></i>{locale==='TR'?'Planlanan':'Planned'}</span><span><i className="actual"></i>{locale==='TR'?'Gerçekleşen':'Actual'}</span></div></div><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={locale==='TR'?'Planlanan ve gerçekleşen ilerleme grafiği':'Planned and actual progress chart'}>{[0,25,50,75,100].map(value=><g key={value}><line x1={padX} x2={width-padX} y1={height-padY-(value/100)*chartH} y2={height-padY-(value/100)*chartH}/><text x={7} y={height-padY-(value/100)*chartH+4}>{value}%</text></g>)}<polygon className="area" points={area}/><polyline className="plan" points={planned}/><polyline className="actual" points={actual}/>{points.map((item,index)=><g className="month" key={item.month}><circle cx={point(item.actual,index).split(',')[0]} cy={point(item.actual,index).split(',')[1]} r="4"/><text x={point(item.actual,index).split(',')[0]} y={height-5} textAnchor="middle">{monthLabel(item.month,locale)}</text></g>)}</svg></div>
}

export function ReportsWorkspace({projects,locale}:{projects:Project[];locale:Locale}){
  const [projectId,setProjectId]=useState('all')
  const [period,setPeriod]=useState<Period>('last6')
  const c=copy[locale]
  const fieldRecords=useMemo(readField,[])
  const procurement=useMemo(readProcurement,[])
  const selectedProjects=projects.filter(project=>projectId==='all'||project.id===projectId)
  const selectedIds=new Set(selectedProjects.map(project=>project.id))
  const packages=costPackages.filter(item=>selectedIds.has(item.projectId))
  const visibleMonths=period==='last3'?3:period==='last6'?6:12
  const curvePoints=useMemo(()=>{
    const months=[...new Set(selectedProjects.flatMap(project=>(monthlyProgress[project.id]||[]).map(item=>item.month)))].sort().slice(-visibleMonths)
    return months.map(month=>{
      let totalBudget=0,plannedValue=0,actualValue=0,ev=0,ac=0
      selectedProjects.forEach(project=>{const series=monthlyProgress[project.id]||[];const current=[...series].reverse().find(item=>item.month<=month);if(!current)return;totalBudget+=project.budget;plannedValue+=current.planned*project.budget;actualValue+=current.actual*project.budget;ev+=current.earnedValue;ac+=current.actualCost})
      return {month,planned:totalBudget?plannedValue/totalBudget:0,actual:totalBudget?actualValue/totalBudget:0,earnedValue:ev,actualCost:ac}
    })
  },[projectId,period,projects])
  const budget=packages.reduce((sum,item)=>sum+item.budget,0)
  const forecast=packages.reduce((sum,item)=>sum+item.forecast,0)
  const committed=packages.reduce((sum,item)=>sum+item.committed,0)
  const actualCost=packages.reduce((sum,item)=>sum+item.actual,0)
  const physical=budget?packages.reduce((sum,item)=>sum+item.physicalProgress*item.budget,0)/budget:0
  const costProgress=budget?actualCost/budget*100:0
  const lastPoint=curvePoints[curvePoints.length-1]
  const scheduleIndex=lastPoint?.planned?lastPoint.actual/lastPoint.planned:1
  const costIndex=lastPoint?.actualCost?lastPoint.earnedValue/lastPoint.actualCost:1
  const variance=forecast-budget
  const selectedField=fieldRecords.filter(item=>selectedIds.has(item.projectId))
  const selectedOrders=procurement.orders.filter(item=>selectedIds.has(item.projectId))
  const selectedReqs=procurement.requisitions.filter(item=>selectedIds.has(item.projectId))
  const decisions=[
    ...(variance>0?[{severity:'critical',title:locale==='TR'?'Tahmini maliyet bütçeyi aşıyor':'Forecast exceeds approved budget',detail:`${money(variance,locale,true)} · ${packages.filter(item=>item.forecast>item.budget).length} ${locale==='TR'?'iş paketi':'work packages'}`}]:[]),
    ...(scheduleIndex<.96?[{severity:'warning',title:locale==='TR'?'Program performansı eşik altında':'Schedule performance is below threshold',detail:`SPI ${percent(scheduleIndex,locale)} · ${percent((lastPoint?.planned||0)-(lastPoint?.actual||0),locale)} ${locale==='TR'?'puan geride':'points behind plan'}`}]:[]),
    ...(selectedField.some(item=>item.lostHours>=3)?[{severity:'warning',title:locale==='TR'?'Saha kayıp süreleri aksiyon bekliyor':'Field lost time requires action',detail:`${selectedField.filter(item=>item.lostHours>=3).length} ${locale==='TR'?'kayıt ·':'records ·'} ${percent(selectedField.reduce((sum,item)=>sum+item.lostHours,0),locale)} ${locale==='TR'?'saat':'hours'}`}]:[]),
    ...(selectedOrders.some(item=>item.status==='Onay Bekliyor')?[{severity:'info',title:locale==='TR'?'Sipariş onayı bekleniyor':'Purchase order approval pending',detail:`${selectedOrders.filter(item=>item.status==='Onay Bekliyor').length} ${locale==='TR'?'sipariş ·':'orders ·'} ${money(selectedOrders.filter(item=>item.status==='Onay Bekliyor').reduce((sum,item)=>sum+item.total,0),locale,true)}`}]:[])
  ]
  if(!decisions.length)decisions.push({severity:'success',title:locale==='TR'?'Kontrol eşikleri içinde':'Within control thresholds',detail:locale==='TR'?'Kritik yönetim aksiyonu bulunmuyor.':'No critical management action is pending.'})

  const portfolioRows=selectedProjects.map(project=>{const projectPackages=costPackages.filter(item=>item.projectId===project.id);const projectBudget=projectPackages.reduce((sum,item)=>sum+item.budget,0);const projectForecast=projectPackages.reduce((sum,item)=>sum+item.forecast,0);const point=(monthlyProgress[project.id]||[]).at(-1);return {id:project.id,project,budget:projectBudget,forecast:projectForecast,variance:projectForecast-projectBudget,planned:point?.planned||0,actual:point?.actual||0,spi:point?.planned?(point.actual/point.planned):1,cpi:point?.actualCost?(point.earnedValue/point.actualCost):1}})
  const portfolioColumns:TableColumnsType<(typeof portfolioRows)[number]>=[
    {title:c.portfolio,key:'project',width:245,render:(_,row)=><div className="kps-report-project"><b>{projectName(row.project,locale)}</b><span>{row.project.code} · {row.project.city}</span></div>},
    {title:locale==='TR'?'Plan / gerçekleşen':'Plan / actual',key:'progress',width:175,render:(_,row)=><div className="kps-report-plan"><span><i style={{width:`${row.planned}%`}}></i><b>{row.planned}%</b></span><span className="actual"><i style={{width:`${row.actual}%`}}></i><b>{row.actual}%</b></span></div>},
    {title:'SPI',dataIndex:'spi',width:80,align:'right',render:value=><b className={value<.95?'negative':'positive'}>{percent(value,locale)}</b>},
    {title:'CPI',dataIndex:'cpi',width:80,align:'right',render:value=><b className={value<.95?'negative':'positive'}>{percent(value,locale)}</b>},
    {title:c.forecast,dataIndex:'forecast',width:135,align:'right',render:value=>money(value,locale,true)},
    {title:c.variance,dataIndex:'variance',width:125,align:'right',render:value=><b className={value>0?'negative':'positive'}>{value>0?'+':''}{money(value,locale,true)}</b>}
  ]
  const packageColumns:TableColumnsType<CostPackage>=[
    {title:locale==='TR'?'İş paketi':'Work Package',key:'package',width:240,render:(_,item)=><div className="kps-package-name"><span>{projects.find(project=>project.id===item.projectId)?.code} / {item.code}</span><b>{packageName(item.name,locale)}</b></div>},
    {title:c.budget,dataIndex:'budget',width:125,align:'right',render:value=>money(value,locale,true)},
    {title:locale==='TR'?'Taahhüt':'Committed',dataIndex:'committed',width:125,align:'right',render:value=>money(value,locale,true)},
    {title:locale==='TR'?'Gerçekleşen maliyet':'Actual Cost',dataIndex:'actual',width:135,align:'right',render:value=>money(value,locale,true)},
    {title:c.forecast,dataIndex:'forecast',width:135,align:'right',render:value=>money(value,locale,true)},
    {title:c.variance,key:'variance',width:125,align:'right',render:(_,item)=>{const value=item.forecast-item.budget;return <b className={value>0?'negative':'positive'}>{value>0?'+':''}{money(value,locale,true)}</b>}},
    {title:c.physical,dataIndex:'physicalProgress',width:150,render:value=><div className="kps-package-progress"><Progress percent={value} showInfo={false}/><b>{value}%</b></div>}
  ]

  const download=(kind:'summary'|'packages'|'field')=>{
    let rows:(string|number)[][]=[]
    if(kind==='summary')rows=[[c.project,c.budget,c.forecast,c.variance,'SPI','CPI'],...portfolioRows.map(row=>[projectName(row.project,locale),row.budget,row.forecast,row.variance,row.spi,row.cpi])]
    if(kind==='packages')rows=[['Project','Code','Work Package','Budget','Committed','Actual','Forecast','Variance'],...packages.map(item=>[projectName(projects.find(project=>project.id===item.projectId)!,locale),item.code,packageName(item.name,locale),item.budget,item.committed,item.actual,item.forecast,item.forecast-item.budget])]
    if(kind==='field')rows=[['Date','Project','Work Item','Plan','Actual','Unit','Lost Hours','Status'],...selectedField.map(item=>[item.date,projectName(projects.find(project=>project.id===item.projectId)!,locale),item.workItem,item.plannedQuantity,item.actualQuantity,item.unit,item.lostHours,item.status])]
    const csv=`\uFEFF${rows.map(row=>row.map(csvCell).join(';')).join('\r\n')}`;const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`kapsam-${kind}-2026-08-13.csv`;anchor.click();URL.revokeObjectURL(url)
  }
  const exportMenu:MenuProps['items']=[{key:'summary',icon:<FileExcelOutlined/>,label:locale==='TR'?'Proje özetini dışa aktar':'Export Project Summary',onClick:()=>download('summary')},{key:'packages',icon:<FileExcelOutlined/>,label:locale==='TR'?'İş paketlerini dışa aktar':'Export Work Packages',onClick:()=>download('packages')},{key:'field',icon:<FileExcelOutlined/>,label:locale==='TR'?'Saha verisini dışa aktar':'Export Field Data',onClick:()=>download('field')}]

  return <div className="kps-module-page kps-reports-workspace"><div className="kps-page-heading compact"><div><span>PROJECT CONTROLS / PERFORMANCE INTELLIGENCE</span><h1>{c.title}</h1><p>{c.description}</p></div><Dropdown menu={{items:exportMenu}} trigger={['click']}><Button icon={<DownloadOutlined/>}>{c.export}</Button></Dropdown></div>
    <section className="kps-report-filters"><label><span>{c.project}</span><Select value={projectId} onChange={setProjectId} options={[{value:'all',label:c.allProjects},...projects.map(project=>({value:project.id,label:`${project.code} · ${projectName(project,locale)}`}))]}/></label><label><span>{c.period}</span><Select value={period} onChange={setPeriod} options={(['last3','last6','ytd'] as Period[]).map(value=>({value,label:c[value]}))}/></label><div><span>{locale==='TR'?'RAPOR TARİHİ':'REPORTING DATE'}</span><b>{scenarioDay()}</b><small>{selectedProjects.length} {locale==='TR'?'proje kapsamda':'projects in scope'}</small></div></section>
    <section className="kps-report-kpis"><article><span>{c.budget}</span><b>{money(budget,locale,true)}</b><small>{money(committed,locale,true)} {locale==='TR'?'taahhüt edildi':'committed'}</small></article><article><span>{c.forecast}</span><b>{money(forecast,locale,true)}</b><small className={variance>0?'negative':'positive'}>{variance>0?<ArrowUpOutlined/>:<ArrowDownOutlined/>} {money(Math.abs(variance),locale,true)} {locale==='TR'?'sapma':'variance'}</small></article><article><span>{c.physical}</span><b>{percent(physical,locale)}%</b><Progress percent={Math.round(physical)} showInfo={false}/><small>{percent(costProgress,locale)}% {locale==='TR'?'maliyet ilerlemesi':'cost progress'}</small></article><article><span>{c.schedule}</span><b>{percent(scheduleIndex,locale)}</b><small className={scheduleIndex<.95?'negative':'positive'}>{scheduleIndex<.95?<WarningFilled/>:<CheckCircleFilled/>} SPI</small></article><article><span>{c.costIndex}</span><b>{percent(costIndex,locale)}</b><small className={costIndex<.95?'negative':'positive'}>{costIndex<.95?<WarningFilled/>:<CheckCircleFilled/>} CPI</small></article></section>
    <section className="kps-report-main"><CurveChart points={curvePoints} locale={locale}/><aside><header><span>MANAGEMENT EXCEPTIONS</span><h3>{c.actions}</h3><b>{decisions.length}</b></header><div>{decisions.map((item,index)=><article className={item.severity} key={`${item.title}-${index}`}>{item.severity==='critical'?<WarningFilled/>:item.severity==='warning'?<ClockCircleOutlined/>:item.severity==='success'?<CheckCircleFilled/>:<FundOutlined/>}<span><b>{item.title}</b><small>{item.detail}</small></span></article>)}</div><footer><span>{locale==='TR'?'Açık satın alma talebi':'Open requisitions'}<b>{selectedReqs.filter(item=>item.status!=='Siparişe Dönüştü').length}</b></span><span>{locale==='TR'?'Aktif sipariş':'Active orders'}<b>{selectedOrders.filter(item=>item.status!=='Tamamlandı').length}</b></span></footer></aside></section>
    <section className="kps-report-table"><header><div><span>PORTFOLIO BENCHMARK</span><h3>{c.portfolio}</h3></div><Tag>{selectedProjects.length} {locale==='TR'?'proje':'projects'}</Tag></header><Table rowKey="id" columns={portfolioColumns} dataSource={portfolioRows} pagination={false} scroll={{x:960}}/></section>
    <section className="kps-report-table packages"><header><div><span>COST BREAKDOWN STRUCTURE</span><h3>{c.packages}</h3></div><div className="kps-report-total"><span>{locale==='TR'?'Toplam tahmini sapma':'Total forecast variance'}</span><b className={variance>0?'negative':'positive'}>{variance>0?'+':''}{money(variance,locale,true)}</b></div></header><Table rowKey={item=>`${item.projectId}-${item.code}`} columns={packageColumns} dataSource={packages} pagination={{pageSize:8,showSizeChanger:false}} scroll={{x:1100}}/></section>
  </div>
}
