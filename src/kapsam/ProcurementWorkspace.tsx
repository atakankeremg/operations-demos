import React, { useEffect, useMemo, useState } from 'react'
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
import Select from 'antd/es/select'
import Space from 'antd/es/space'
import Table from 'antd/es/table'
import Tabs from 'antd/es/tabs'
import Tag from 'antd/es/tag'
import type { TableColumnsType } from 'antd'
import {
  SearchOutlined,
  CheckCircleFilled,
  DeleteOutlined,
  EditOutlined,
  FileDoneOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { seedEstimates } from './discoveryData'
import { seedOffers, seedOrders, seedRequisitions } from './procurementData'
import { unitOptions } from './discoveryData'
import type { Estimate, Priority, Project, PurchaseOrder, Requisition, RequisitionLine, RequisitionStatus, SupplierOffer } from './types'

type Locale = 'TR' | 'EN'
type WorkspaceTab = 'requests' | 'comparison' | 'orders'
type AllocationMap = Record<string, Record<string, number>>
interface ProcurementStore { requisitions: Requisition[]; offers: SupplierOffer[]; orders: PurchaseOrder[] }

const storageKey = 'kapsam-procurement-v2'
const estimateStorageKey = 'kapsam-estimates-v1'
const readStore = (): ProcurementStore => {
  try { const stored = localStorage.getItem(storageKey); return stored ? JSON.parse(stored) as ProcurementStore : { requisitions:seedRequisitions, offers:seedOffers, orders:seedOrders } }
  catch { return { requisitions:seedRequisitions, offers:seedOffers, orders:seedOrders } }
}
const readEstimates = (): Estimate[] => { try { const stored=localStorage.getItem(estimateStorageKey); return stored ? JSON.parse(stored) as Estimate[] : seedEstimates } catch { return seedEstimates } }

const copy = {
  TR:{
    title:'Talep, teklif ve sipariş',description:'İhtiyacı kaynağından alın, teklifleri kalem bazında karşılaştırın ve kararı siparişe dönüştürün.',requests:'Satın alma talepleri',comparison:'Teklif karşılaştırma',orders:'Siparişler',add:'Yeni talep',
    project:'Proje',allProjects:'Tüm projeler',request:'Talep',status:'Durum',priority:'Öncelik',requester:'Talep eden',needed:'İhtiyaç tarihi',lines:'Kalem',actions:'İşlemler',edit:'Düzenle',delete:'Sil',save:'Kaydet',cancel:'Vazgeç',
    totalRequests:'Aktif talepler',pendingDecision:'Karar bekleyen',openValue:'Teklif kapsamı',activeOrders:'Aktif siparişler',autoAllocate:'En uyguna dağıt',clear:'Dağılımı temizle',createOrders:'Onaylı siparişleri oluştur',decisionNote:'Karar notu',
    requestedLine:'Talep kalemi',requestedQty:'Talep miktarı',quantity:'Miktar',allocate:'Onaylanan miktar',unitPrice:'Birim fiyat',lineTotal:'Satır toplamı',lead:'Termin',minimum:'En uygun',technical:'Teknik',orderDetail:'Sipariş detayı'
  },
  EN:{
    title:'Requisitions, bids & orders',description:'Capture demand at source, compare bids by line and convert the decision into purchase orders.',requests:'Purchase Requisitions',comparison:'Bid Comparison',orders:'Purchase Orders',add:'New Requisition',
    project:'Project',allProjects:'All Projects',request:'Requisition',status:'Status',priority:'Priority',requester:'Requested by',needed:'Required date',lines:'Lines',actions:'Actions',edit:'Edit',delete:'Delete',save:'Save',cancel:'Cancel',
    totalRequests:'Active Requisitions',pendingDecision:'Pending Decision',openValue:'Quoted Scope',activeOrders:'Active Orders',autoAllocate:'Allocate to Lowest',clear:'Clear Allocation',createOrders:'Create Approved Orders',decisionNote:'Decision Note',
    requestedLine:'Requisition Line',requestedQty:'Requested Quantity',quantity:'Quantity',allocate:'Approved Quantity',unitPrice:'Unit Price',lineTotal:'Line Total',lead:'Lead Time',minimum:'Lowest',technical:'Technical',orderDetail:'Purchase Order Details'
  }
} as const

const formatMoney = (value:number, locale:Locale, compact=false) => new Intl.NumberFormat(locale==='TR'?'tr-TR':'en-US',{style:'currency',currency:'TRY',notation:compact?'compact':'standard',maximumFractionDigits:compact?1:2}).format(value)
const formatDate = (value:string, locale:Locale) => new Intl.DateTimeFormat(locale==='TR'?'tr-TR':'en-GB').format(new Date(`${value}T00:00:00`))
const translateStatus = (value:RequisitionStatus,locale:Locale) => locale==='TR'?value:({'Taslak':'Draft','Teklif Bekliyor':'Awaiting Bids','Karar Bekliyor':'Pending Award','Siparişe Dönüştü':'Converted to Order'})[value]
const translatePriority = (value:Priority,locale:Locale) => locale==='TR'?value:({Normal:'Normal','Yüksek':'High','Kritik':'Critical'})[value]
const translateTechnical = (value:string,locale:Locale) => locale==='TR'?value:({'Uygun':'Compliant','Koşullu':'Conditional','Uygun Değil':'Non-compliant'} as Record<string,string>)[value]
const translateOrderStatus = (value:PurchaseOrder['status'],locale:Locale) => locale==='TR'?value:({'Onay Bekliyor':'Pending Approval','Tedarikçiye İletildi':'Sent to Supplier','Kısmi Teslim':'Partially Delivered','Tamamlandı':'Completed'})[value]
const translateCommercialTerm = (value:string,locale:Locale) => {
  if(locale==='TR')return value
  return ({'Şantiye teslim':'Delivered at Site','Depo teslim':'Warehouse Delivery','Fabrika teslim':'Ex Works'} as Record<string,string>)[value]||value.replace(/gün/gi,'days')
}

export function ProcurementWorkspace({ projects, locale, initialTab='requests' }: { projects:Project[]; locale:Locale; initialTab?:WorkspaceTab }) {
  const { modal, message } = App.useApp()
  const [form] = Form.useForm()
  const [offerForm] = Form.useForm()
  const [store,setStore] = useState<ProcurementStore>(readStore)
  const [tab,setTab] = useState<WorkspaceTab>((['requests','comparison','orders'] as WorkspaceTab[]).includes(initialTab) ? initialTab : 'requests')
  const [projectId,setProjectId] = useState<string>('all')
  const [requestSearch,setRequestSearch] = useState('')
  const [statusFilter,setStatusFilter] = useState<RequisitionStatus|'all'>('all')
  const [selectedRequestId,setSelectedRequestId] = useState(seedRequisitions[0].id)
  const [drawerOpen,setDrawerOpen] = useState(false)
  const [editingRequest,setEditingRequest] = useState<Requisition|null>(null)
  const [offerDrawerOpen,setOfferDrawerOpen] = useState(false)
  const [editingOffer,setEditingOffer] = useState<SupplierOffer|null>(null)
  const [allocations,setAllocations] = useState<AllocationMap>({})
  const [decisionNote,setDecisionNote] = useState('')
  const [orderDetail,setOrderDetail] = useState<PurchaseOrder|null>(null)
  const watchedProjectId=Form.useWatch('projectId',form)
  const watchedOfferCurrency=Form.useWatch('currency',offerForm)||'TRY'
  const c=copy[locale]
  const estimates=useMemo(readEstimates,[store.requisitions.length])
  const normalizedSearch=requestSearch.trim().toLocaleLowerCase(locale==='TR'?'tr-TR':'en-US')
  const projectScopedRequests=store.requisitions.filter(request=>projectId==='all'||request.projectId===projectId)
  const filteredRequests=projectScopedRequests.filter(request=>(statusFilter==='all'||request.status===statusFilter)&&(!normalizedSearch||`${request.code} ${request.title} ${request.requester} ${request.department}`.toLocaleLowerCase(locale==='TR'?'tr-TR':'en-US').includes(normalizedSearch)))
  const comparisonCandidates=projectScopedRequests.filter(request=>request.status==='Teklif Bekliyor'||request.status==='Karar Bekliyor')
  const selectedRequest=comparisonCandidates.find(request=>request.id===selectedRequestId)||comparisonCandidates[0]
  const requestOffers=store.offers.filter(offer=>offer.requisitionId===selectedRequest?.id)
  const filteredOrders=store.orders.filter(order=>projectId==='all'||order.projectId===projectId)

  useEffect(()=>{localStorage.setItem(storageKey,JSON.stringify(store))},[store])
  useEffect(()=>{if(comparisonCandidates.length&&!comparisonCandidates.some(request=>request.id===selectedRequestId))setSelectedRequestId(comparisonCandidates[0].id)},[comparisonCandidates,selectedRequestId])

  const estimatedQuoteValue=store.offers.reduce((sum,offer)=>sum+offer.lines.reduce((lineSum,line)=>lineSum+line.unitPrice*line.offeredQuantity,0),0)
  const pending=store.requisitions.filter(request=>request.status==='Karar Bekliyor').length
  const activeOrders=store.orders.filter(order=>order.status!=='Tamamlandı').length
  const projectEstimateItems=(requestProjectId:string)=>{
    const latest=estimates.filter(estimate=>estimate.projectId===requestProjectId).sort((a,b)=>b.revision-a.revision)[0]
    return (latest?.nodes||[]).filter(node=>node.kind==='item')
  }

  const openCreate=()=>{setEditingRequest(null);form.resetFields();form.setFieldsValue({projectId:projects[0]?.id,department:'Saha Operasyonları',requester:'Demo Kullanıcı 2',priority:'Normal',costCenter:'',deliveryLocation:'',requestDate:dayjs(),neededDate:dayjs().add(21,'day'),lines:[{quantity:1,unit:'adet',neededDate:dayjs().add(21,'day')} ]});setDrawerOpen(true)}
  const openEdit=(request:Requisition)=>{setEditingRequest(request);form.setFieldsValue({...request,requestDate:dayjs(request.requestDate),neededDate:dayjs(request.neededDate),lines:request.lines.map(line=>({...line,neededDate:dayjs(line.neededDate)}))});setDrawerOpen(true)}
  const saveRequest=(values:Record<string,any>)=>{
    const lines:RequisitionLine[]=values.lines.map((line:Record<string,any>,index:number)=>({id:line.id||`req-line-${Date.now()}-${index}`,estimateNodeId:line.estimateNodeId,code:line.code||`D-${String(index+1).padStart(3,'0')}`,description:line.description,quantity:Number(line.quantity),unit:line.unit,neededDate:(line.neededDate as Dayjs).format('YYYY-MM-DD'),technicalNote:line.technicalNote||''}))
    if(editingRequest){setStore(current=>({...current,requisitions:current.requisitions.map(request=>request.id===editingRequest.id?{...request,...values,requestDate:(values.requestDate as Dayjs).format('YYYY-MM-DD'),neededDate:(values.neededDate as Dayjs).format('YYYY-MM-DD'),lines}:request)}))}
    else{const created:Requisition={id:`req-${Date.now()}`,code:`SAT-${String(26040+store.requisitions.length+1)}`,...values,status:'Taslak',requestDate:(values.requestDate as Dayjs).format('YYYY-MM-DD'),neededDate:(values.neededDate as Dayjs).format('YYYY-MM-DD'),lines} as Requisition;setStore(current=>({...current,requisitions:[created,...current.requisitions]}));setSelectedRequestId(created.id)}
    setDrawerOpen(false);message.success(locale==='TR'?'Talep kaydedildi.':'Requisition saved.')
  }
  const deleteRequest=(request:Requisition)=>{
    if(request.status!=='Taslak'){message.warning(locale==='TR'?'Yalnızca taslak talepler silinebilir. Teklif süreci başlayan kayıtlar denetim izi için korunur.':'Only draft requisitions can be deleted. Records in the bidding workflow are retained for auditability.');return}
    modal.confirm({title:locale==='TR'?`${request.code} silinsin mi?`:`Delete ${request.code}?`,content:locale==='TR'?'Taslak talep kalıcı olarak kaldırılır.':'The draft requisition will be removed.',okText:c.delete,okButtonProps:{danger:true},cancelText:c.cancel,onOk:()=>setStore(current=>({...current,requisitions:current.requisitions.filter(item=>item.id!==request.id)}))})
  }
  const sendToBid=(request:Requisition)=>{setStore(current=>({...current,requisitions:current.requisitions.map(item=>item.id===request.id?{...item,status:'Teklif Bekliyor'}:item)}));message.success(locale==='TR'?'Talep teklif toplama aşamasına alındı.':'Requisition moved to bid collection.')}

  const openOfferCreate=()=>{
    if(!selectedRequest)return
    setEditingOffer(null)
    offerForm.resetFields()
    offerForm.setFieldsValue({currency:requestOffers[0]?.currency||'TRY',paymentTerm:'45 gün',validityDate:dayjs().add(14,'day'),deliveryTerm:'Şantiye teslim',score:80,lines:selectedRequest.lines.map(line=>({requisitionLineId:line.id,unitPrice:null,offeredQuantity:line.quantity,leadDays:14,technicalStatus:'Uygun'}))})
    setOfferDrawerOpen(true)
  }
  const openOfferEdit=(offer:SupplierOffer)=>{
    setEditingOffer(offer)
    offerForm.setFieldsValue({...offer,validityDate:dayjs(offer.validityDate)})
    setOfferDrawerOpen(true)
  }
  const saveOffer=(values:Record<string,any>)=>{
    if(!selectedRequest)return
    const offer:SupplierOffer={id:editingOffer?.id||`off-${Date.now()}`,requisitionId:selectedRequest.id,supplier:values.supplier,offerNo:values.offerNo,currency:values.currency,paymentTerm:values.paymentTerm,validityDate:(values.validityDate as Dayjs).format('YYYY-MM-DD'),deliveryTerm:values.deliveryTerm,score:Number(values.score),lines:values.lines.map((line:Record<string,any>,index:number)=>({requisitionLineId:selectedRequest.lines[index].id,unitPrice:Number(line.unitPrice),offeredQuantity:Number(line.offeredQuantity),leadDays:Number(line.leadDays),technicalStatus:line.technicalStatus}))}
    setStore(current=>{
      const offers=editingOffer?current.offers.map(item=>item.id===editingOffer.id?offer:item):[...current.offers,offer]
      const bidCount=offers.filter(item=>item.requisitionId===selectedRequest.id).length
      return {...current,offers,requisitions:current.requisitions.map(item=>item.id===selectedRequest.id?{...item,status:bidCount>=2?'Karar Bekliyor':'Teklif Bekliyor'}:item)}
    })
    setAllocations({});setOfferDrawerOpen(false);message.success(locale==='TR'?'Tedarikçi teklifi kaydedildi.':'Supplier bid saved.')
  }
  const deleteOffer=(offer:SupplierOffer)=>modal.confirm({title:locale==='TR'?`${offer.supplier} teklifi silinsin mi?`:`Delete bid from ${offer.supplier}?`,content:locale==='TR'?'Teklif karşılaştırma matrisinden kaldırılır.':'The bid will be removed from the comparison matrix.',okText:c.delete,okButtonProps:{danger:true},cancelText:c.cancel,onOk:()=>{setStore(current=>{const offers=current.offers.filter(item=>item.id!==offer.id);const bidCount=offers.filter(item=>item.requisitionId===offer.requisitionId).length;return {...current,offers,requisitions:current.requisitions.map(item=>item.id===offer.requisitionId?{...item,status:bidCount>=2?'Karar Bekliyor':'Teklif Bekliyor'}:item)}});setAllocations({})}})
  const updateOrderStatus=(status:PurchaseOrder['status'])=>{
    if(!orderDetail)return
    const updated={...orderDetail,status}
    setStore(current=>({...current,orders:current.orders.map(order=>order.id===updated.id?updated:order)}));setOrderDetail(updated);message.success(locale==='TR'?'Sipariş durumu güncellendi.':'Purchase order status updated.')
  }

  const getAllocation=(lineId:string,offerId:string)=>allocations[lineId]?.[offerId]||0
  const setAllocation=(line:RequisitionLine,offer:SupplierOffer,value:number|null)=>{
    const offerLine=offer.lines.find(item=>item.requisitionLineId===line.id);if(!offerLine)return
    const others=Object.entries(allocations[line.id]||{}).filter(([id])=>id!==offer.id).reduce((sum,[,qty])=>sum+qty,0)
    const quantity=Math.max(0,Math.min(Number(value||0),offerLine.offeredQuantity,line.quantity-others))
    setAllocations(current=>({...current,[line.id]:{...(current[line.id]||{}),[offer.id]:quantity}}))
  }
  const autoAllocate=()=>{
    if(!selectedRequest)return
    const next:AllocationMap={}
    selectedRequest.lines.forEach(line=>{let remaining=line.quantity;next[line.id]={};requestOffers.map(offer=>({offer,line:offer.lines.find(item=>item.requisitionLineId===line.id)})).filter(item=>item.line&&item.line.technicalStatus!=='Uygun Değil').sort((a,b)=>(a.line?.unitPrice||0)-(b.line?.unitPrice||0)).forEach(({offer,line:offerLine})=>{if(!offerLine||remaining<=0)return;const qty=Math.min(remaining,offerLine.offeredQuantity);next[line.id][offer.id]=qty;remaining-=qty})})
    setAllocations(next);message.success(locale==='TR'?'Miktarlar uygun teklifler içinde en düşük birim fiyattan başlayarak dağıtıldı.':'Quantities were allocated from the lowest compliant unit price upward.')
  }
  const selectedTotal=selectedRequest?.lines.reduce((sum,line)=>sum+requestOffers.reduce((offerSum,offer)=>{const offerLine=offer.lines.find(item=>item.requisitionLineId===line.id);return offerSum+getAllocation(line.id,offer.id)*(offerLine?.unitPrice||0)},0),0)||0
  const allocationComplete=!!selectedRequest&&selectedRequest.lines.every(line=>Object.values(allocations[line.id]||{}).reduce((a,b)=>a+b,0)===line.quantity)
  const completedLineCount=selectedRequest?.lines.filter(line=>Object.values(allocations[line.id]||{}).reduce((a,b)=>a+b,0)===line.quantity).length||0
  const createOrders=()=>{
    if(!selectedRequest||!allocationComplete||!decisionNote.trim())return
    const orderStamp=Date.now()
    const created:PurchaseOrder[]=requestOffers.flatMap((offer,offerIndex)=>{
      const lines=selectedRequest.lines.flatMap(line=>{const qty=getAllocation(line.id,offer.id);const offerLine=offer.lines.find(item=>item.requisitionLineId===line.id);return qty&&offerLine?[{id:`pol-${orderStamp}-${offer.id}-${line.id}`,requisitionLineId:line.id,description:line.description,quantity:qty,unit:line.unit,unitPrice:offerLine.unitPrice,amount:qty*offerLine.unitPrice}]:[]})
      if(!lines.length)return[]
      return[{id:`po-${orderStamp}-${offer.id}`,projectId:selectedRequest.projectId,requisitionId:selectedRequest.id,code:`SİP-${String(26090+store.orders.length+offerIndex+1).padStart(5,'0')}`,supplier:offer.supplier,currency:offer.currency,orderDate:'2026-08-12',deliveryDate:selectedRequest.neededDate,status:'Onay Bekliyor',total:lines.reduce((sum,line)=>sum+line.amount,0),decisionNote:decisionNote.trim(),lines} as PurchaseOrder]
    })
    setStore(current=>({...current,orders:[...created,...current.orders],requisitions:current.requisitions.map(request=>request.id===selectedRequest.id?{...request,status:'Siparişe Dönüştü'}:request)}));setAllocations({});setDecisionNote('');setTab('orders');message.success(locale==='TR'?`${created.length} tedarikçi için sipariş oluşturuldu.`:`Orders created for ${created.length} suppliers.`)
  }

  const requestColumns:TableColumnsType<Requisition>=[
    {title:c.request,key:'request',width:290,render:(_,request)=><button className="kps-proc-request-name" onClick={()=>{if(request.status==='Taslak'){openEdit(request);return}setSelectedRequestId(request.id);setTab(request.status==='Siparişe Dönüştü'?'orders':'comparison')}}><b>{request.title}</b><span>{request.code} · {projects.find(project=>project.id===request.projectId)?.name}</span></button>},
    {title:c.status,dataIndex:'status',key:'status',width:150,render:value=><Tag className={`kps-req-status status-${['Taslak','Teklif Bekliyor','Karar Bekliyor','Siparişe Dönüştü'].indexOf(value)}`}>{translateStatus(value,locale)}</Tag>},
    {title:c.priority,dataIndex:'priority',key:'priority',width:105,render:value=><span className={`kps-priority ${value.toLowerCase()}`}>{translatePriority(value,locale)}</span>},
    {title:c.requester,dataIndex:'requester',key:'requester',width:145},
    {title:c.needed,dataIndex:'neededDate',key:'neededDate',width:120,render:value=>formatDate(value,locale)},
    {title:c.lines,key:'lines',width:75,align:'center',render:(_,request)=><b>{request.lines.length}</b>},
    {title:'',key:'actions',width:200,fixed:'right',render:(_,request)=><Space size={2}>{request.status==='Taslak'&&<Button type="text" onClick={()=>sendToBid(request)}>{locale==='TR'?'Teklife çıkar':'Request Bids'}</Button>}<Button disabled={request.status!=='Taslak'} type="text" icon={<EditOutlined/>} aria-label={c.edit} onClick={()=>openEdit(request)}/><Button disabled={request.status!=='Taslak'} danger type="text" icon={<DeleteOutlined/>} aria-label={c.delete} onClick={()=>deleteRequest(request)}/></Space>}
  ]

  const requestList=<><div className="kps-proc-toolbar"><Input prefix={<SearchOutlined />} value={requestSearch} onChange={event=>setRequestSearch(event.target.value)} allowClear placeholder={locale==='TR'?'Talep kodu, açıklama veya talep eden ara':'Search code, description or requester'}/><Select value={projectId} onChange={setProjectId} options={[{value:'all',label:c.allProjects},...projects.map(project=>({value:project.id,label:project.name}))]}/><Select value={statusFilter} onChange={setStatusFilter} options={[{value:'all',label:locale==='TR'?'Tüm durumlar':'All Statuses'},...(['Taslak','Teklif Bekliyor','Karar Bekliyor','Siparişe Dönüştü'] as RequisitionStatus[]).map((value,index)=>({value,label:<span className={`kps-option-dot req-${index}`}>{translateStatus(value,locale)}</span>}))]}/><span>{filteredRequests.length} {locale==='TR'?'talep':'requisitions'}</span></div><div className="kps-proc-table"><Table rowKey="id" columns={requestColumns} dataSource={filteredRequests} pagination={false} scroll={{x:1120,y:480}} locale={{emptyText:<Empty/>}}/></div></>

  const comparison=selectedRequest?<div className="kps-bid-workspace">
    <section className="kps-bid-command"><div><label>{c.request}<Select value={selectedRequest.id} onChange={value=>{setSelectedRequestId(value);setAllocations({})}} options={comparisonCandidates.map(request=>({value:request.id,label:`${request.code} · ${request.title}`}))}/></label><p>{projects.find(project=>project.id===selectedRequest.projectId)?.name} · {selectedRequest.lines.length} {locale==='TR'?'kalem':'lines'} · {formatDate(selectedRequest.neededDate,locale)}</p></div><div className="kps-bid-actions"><Button icon={<PlusOutlined/>} onClick={openOfferCreate}>{locale==='TR'?'Teklif ekle':'Add Bid'}</Button><Button onClick={()=>setAllocations({})}>{c.clear}</Button><Button icon={<ThunderboltOutlined/>} disabled={!requestOffers.length} onClick={autoAllocate}>{c.autoAllocate}</Button></div><aside><span>{locale==='TR'?'ONAYLI DAĞILIM':'APPROVED ALLOCATION'}</span><b>{formatMoney(selectedTotal,locale,true)}</b><small>{completedLineCount} / {selectedRequest.lines.length} {locale==='TR'?'kalem tamamlandı':'lines completed'}</small></aside></section>
    {requestOffers.length?<section className="kps-bid-scroll"><div className="kps-bid-matrix" style={{'--offer-count':requestOffers.length} as React.CSSProperties}>
      <header><div><span>REQUISITION LINES</span><b>{selectedRequest.code}</b><small>{locale==='TR'?'Talep kalemleri':'Requested items'}</small></div>{requestOffers.map(offer=><article key={offer.id}><div><b>{offer.supplier}</b><Tag>{offer.score}/100</Tag></div><span>{offer.offerNo}</span><small>{translateCommercialTerm(offer.paymentTerm,locale)} · {translateCommercialTerm(offer.deliveryTerm,locale)}</small><div className="kps-offer-tools"><button type="button" aria-label={c.edit} onClick={()=>openOfferEdit(offer)}><EditOutlined/></button><button type="button" aria-label={c.delete} onClick={()=>deleteOffer(offer)}><DeleteOutlined/></button></div></article>)}</header>
      {selectedRequest.lines.map((line,lineIndex)=>{const available=requestOffers.map(offer=>offer.lines.find(item=>item.requisitionLineId===line.id)).filter(Boolean);const minPrice=Math.min(...available.filter(item=>item?.technicalStatus!=='Uygun Değil').map(item=>item?.unitPrice||Infinity));const allocated=Object.values(allocations[line.id]||{}).reduce((a,b)=>a+b,0);return <section className="kps-bid-row" key={line.id}><div className="kps-bid-demand"><span>{String(lineIndex+1).padStart(2,'0')} · {line.code}</span><h3>{line.description}</h3><p>{line.technicalNote||'—'}</p><strong>{line.quantity.toLocaleString(locale==='TR'?'tr-TR':'en-US')} {line.unit}<small>{allocated} {locale==='TR'?'dağıtıldı':'allocated'}</small></strong></div>{requestOffers.map(offer=>{const offerLine=offer.lines.find(item=>item.requisitionLineId===line.id);const qty=getAllocation(line.id,offer.id);if(!offerLine)return <div className="kps-bid-cell empty"><span>{locale==='TR'?'Teklif yok':'No bid'}</span></div>;const isMinimum=offerLine.unitPrice===minPrice;return <div key={offer.id} className={`kps-bid-cell ${qty?'approved':''} ${offerLine.technicalStatus==='Uygun Değil'?'rejected':''}`}><div className="kps-bid-price"><span>{c.unitPrice}</span>{isMinimum&&<Tag color="gold"><SafetyCertificateOutlined/> {c.minimum}</Tag>}<b>{formatMoney(offerLine.unitPrice,locale)}</b><small>{offerLine.offeredQuantity} {line.unit} · {offerLine.leadDays} {locale==='TR'?'gün':'days'}</small></div><div className="kps-bid-compliance"><span className={offerLine.technicalStatus==='Uygun'?'ok':'warn'}>{translateTechnical(offerLine.technicalStatus,locale)}</span></div><label><span>{c.allocate}</span><InputNumber value={qty||null} min={0} max={Math.min(offerLine.offeredQuantity,line.quantity)} controls={false} disabled={offerLine.technicalStatus==='Uygun Değil'} addonAfter={line.unit} onChange={value=>setAllocation(line,offer,value)}/></label>{qty>0&&<strong>{c.lineTotal}<b>{formatMoney(qty*offerLine.unitPrice,locale)}</b></strong>}</div>})}</section>})}
    </div></section>:<section className="kps-no-bids"><FileDoneOutlined/><div><h3>{locale==='TR'?'Henüz tedarikçi teklifi bulunmuyor':'No supplier bids yet'}</h3><p>{locale==='TR'?'Karşılaştırma matrisini oluşturmak için ilk tedarikçi teklifini girin.':'Register the first supplier bid to build the comparison matrix.'}</p></div><Button type="primary" icon={<PlusOutlined/>} onClick={openOfferCreate}>{locale==='TR'?'İlk teklifi ekle':'Add First Bid'}</Button></section>}
    <section className="kps-bid-decision"><div><span>{c.decisionNote}</span><Input.TextArea value={decisionNote} onChange={event=>setDecisionNote(event.target.value)} rows={2} maxLength={500} showCount placeholder={locale==='TR'?'Ticari ve teknik kararın gerekçesini yazın.':'Document the commercial and technical rationale.'}/></div><aside><span>{allocationComplete?<><CheckCircleFilled/> {locale==='TR'?'Tüm miktarlar dağıtıldı':'All quantities allocated'}</>:locale==='TR'?'Eksik dağılım bulunuyor':'Allocation incomplete'}</span><Button type="primary" icon={<ShoppingCartOutlined/>} disabled={!allocationComplete||!decisionNote.trim()} onClick={createOrders}>{c.createOrders}</Button></aside></section>
  </div>:<Empty description={locale==='TR'?'Karşılaştırılabilir teklif bulunamadı.':'No comparable bids found.'}/>

  const orderPortfolioTotal=filteredOrders.reduce((sum,order)=>sum+order.total,0)
  const pendingApprovalOrders=filteredOrders.filter(order=>order.status==='Onay Bekliyor').length
  const orderedDeliveries=[...filteredOrders].sort((a,b)=>a.deliveryDate.localeCompare(b.deliveryDate))
  const orders=<div className="kps-order-workspace"><div className="kps-order-grid">{filteredOrders.map(order=><article key={order.id} onClick={()=>setOrderDetail(order)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setOrderDetail(order)}}} tabIndex={0} role="button"><header><span>{order.code}</span><Tag>{translateOrderStatus(order.status,locale)}</Tag></header><div><FileDoneOutlined/><span>{order.supplier}</span><h3>{formatMoney(order.total,locale)}</h3><p>{projects.find(project=>project.id===order.projectId)?.name}</p></div><dl><div><dt>{locale==='TR'?'Sipariş tarihi':'Order date'}</dt><dd>{formatDate(order.orderDate,locale)}</dd></div><div><dt>{c.needed}</dt><dd>{formatDate(order.deliveryDate,locale)}</dd></div><div><dt>{c.lines}</dt><dd>{order.lines.length}</dd></div></dl><button>{locale==='TR'?'Siparişi incele':'Review order'} →</button></article>)}{!filteredOrders.length&&<Empty/>}</div><aside className="kps-order-overview"><header><span>{locale==='TR'?'SİPARİŞ PORTFÖYÜ':'ORDER PORTFOLIO'}</span><h3>{locale==='TR'?'Taahhüt ve teslimat görünümü':'Commitment & delivery overview'}</h3></header><section className="kps-order-summary"><div><span>{locale==='TR'?'Toplam taahhüt':'Total commitment'}</span><b>{formatMoney(orderPortfolioTotal,locale,true)}</b></div><div><span>{locale==='TR'?'Onay bekleyen':'Pending approval'}</span><b>{pendingApprovalOrders}</b></div><div><span>{locale==='TR'?'Aktif tedarikçi':'Active suppliers'}</span><b>{new Set(filteredOrders.map(order=>order.supplier)).size}</b></div></section><section className="kps-delivery-plan"><div className="kps-overview-title"><span>{locale==='TR'?'YAKLAŞAN TESLİMATLAR':'UPCOMING DELIVERIES'}</span><small>{filteredOrders.length} {locale==='TR'?'sipariş':'orders'}</small></div>{orderedDeliveries.slice(0,5).map((order,index)=><button key={order.id} type="button" onClick={()=>setOrderDetail(order)}><i>{String(index+1).padStart(2,'0')}</i><span><b>{order.supplier}</b><small>{order.code} · {projects.find(project=>project.id===order.projectId)?.name}</small></span><strong>{formatDate(order.deliveryDate,locale)}<small>{formatMoney(order.total,locale,true)}</small></strong></button>)}{!orderedDeliveries.length&&<Empty image={Empty.PRESENTED_IMAGE_SIMPLE}/>}</section><footer><CheckCircleFilled/><span><b>{locale==='TR'?'Karar izi korunuyor':'Decision trail retained'}</b><small>{locale==='TR'?'Her sipariş, onay notu ve kaynak teklifle izlenebilir.':'Every order remains traceable to its award note and source bid.'}</small></span></footer></aside></div>

  return <div className="kps-module-page kps-proc-workspace"><div className="kps-page-heading compact"><div><span>PROCURE-TO-ORDER CONTROL</span><h1>{c.title}</h1><p>{c.description}</p></div><Button type="primary" icon={<PlusOutlined/>} onClick={openCreate}>{c.add}</Button></div>
    <section className="kps-proc-kpis"><article><span>{c.totalRequests}</span><b>{store.requisitions.filter(item=>item.status!=='Siparişe Dönüştü').length}</b><small>{locale==='TR'?'Portföy genelinde':'Across portfolio'}</small></article><article><span>{c.pendingDecision}</span><b>{pending}</b><small>{locale==='TR'?'Teklif değerlendirmesinde':'In bid evaluation'}</small></article><article><span>{c.openValue}</span><b>{formatMoney(estimatedQuoteValue,locale,true)}</b><small>{store.offers.length} {locale==='TR'?'geçerli teklif':'valid bids'}</small></article><article><span>{c.activeOrders}</span><b>{activeOrders}</b><small>{formatMoney(store.orders.reduce((sum,order)=>sum+order.total,0),locale,true)}</small></article></section>
    <Tabs activeKey={tab} onChange={key=>{setTab(key as WorkspaceTab);history.replaceState({},'',`#/demo/atlas/procurement/${key}`)}} className="kps-proc-tabs" items={[{key:'requests',label:c.requests,children:requestList},{key:'comparison',label:c.comparison,children:comparison},{key:'orders',label:c.orders,children:orders}]}/>

    <Drawer open={drawerOpen} onClose={()=>setDrawerOpen(false)} width={760} className="kps-project-drawer kps-req-editor" destroyOnClose title={<div><span>REQUISITION MASTER</span><b>{editingRequest?c.edit:c.add}</b></div>} extra={<Space><Button onClick={()=>setDrawerOpen(false)}>{c.cancel}</Button><Button type="primary" onClick={()=>form.submit()}>{c.save}</Button></Space>}><Form form={form} layout="vertical" requiredMark="optional" onFinish={saveRequest}>
      <div className="kps-form-section"><span>01 / REQUEST CONTEXT</span><p>{locale==='TR'?'İhtiyacın sahibi, proje bağlamı ve teslim beklentisi.':'Demand owner, project context and delivery expectation.'}</p></div>
      <div className="kps-form-grid"><Form.Item name="projectId" label={c.project} rules={[{required:true}]}><Select options={projects.map(project=>({value:project.id,label:`${project.code} · ${project.name}`}))}/></Form.Item><Form.Item name="priority" label={c.priority}><Select options={(['Normal','Yüksek','Kritik'] as Priority[]).map(value=>({value,label:translatePriority(value,locale)}))}/></Form.Item></div>
      <Form.Item name="title" label={locale==='TR'?'Talep başlığı':'Requisition title'} rules={[{required:true}]}><Input/></Form.Item><div className="kps-form-grid"><Form.Item name="department" label={locale==='TR'?'Talep eden birim':'Requesting department'} rules={[{required:true}]}><Input/></Form.Item><Form.Item name="requester" label={c.requester} rules={[{required:true}]}><Select options={['Demo Kullanıcı 1','Demo Kullanıcı 2','Demo Kullanıcı 5'].map(value=>({value,label:value}))}/></Form.Item></div>
      <div className="kps-form-grid"><Form.Item name="requestDate" label={locale==='TR'?'Talep tarihi':'Request date'} rules={[{required:true}]}><DatePicker format="DD.MM.YYYY"/></Form.Item><Form.Item name="neededDate" label={c.needed} rules={[{required:true}]}><DatePicker format="DD.MM.YYYY"/></Form.Item></div><div className="kps-form-grid"><Form.Item name="costCenter" label={locale==='TR'?'Masraf merkezi':'Cost center'} rules={[{required:true}]}><Input/></Form.Item><Form.Item name="deliveryLocation" label={locale==='TR'?'Teslimat noktası':'Delivery location'} rules={[{required:true}]}><Input/></Form.Item></div><Form.Item name="description" label={locale==='TR'?'Talep açıklaması':'Business justification'}><Input.TextArea rows={3}/></Form.Item>
      <div className="kps-form-section"><span>02 / REQUISITION LINES</span><p>{locale==='TR'?'Kalemi keşiften seçebilir veya bağlantısız bağımsız ihtiyaç olarak girebilirsiniz.':'Select an estimate item or enter a standalone requirement.'}</p></div>
      <Form.List name="lines">{(fields,{add,remove})=><div className="kps-req-lines">{fields.map((field,index)=>{const selectedProjectId=watchedProjectId||projects[0]?.id;return <section key={field.key}><header><span>{String(index+1).padStart(2,'0')}</span><b>{locale==='TR'?'Talep kalemi':'Requisition line'}</b>{fields.length>1&&<Button danger type="text" icon={<DeleteOutlined/>} onClick={()=>remove(field.name)}/>}</header><Form.Item name={[field.name,'id']} hidden><Input/></Form.Item><Form.Item name={[field.name,'estimateNodeId']} label={locale==='TR'?'Keşif bağlantısı (opsiyonel)':'Estimate link (optional)'}><Select allowClear showSearch placeholder={locale==='TR'?'Bağımsız kalem':'Standalone line'} options={projectEstimateItems(selectedProjectId).map(node=>({value:node.id,label:`${node.code} · ${node.name}`}))} onChange={value=>{const node=projectEstimateItems(selectedProjectId).find(item=>item.id===value);if(node){const current=form.getFieldValue(['lines',field.name])||{};form.setFieldValue(['lines',field.name],{...current,estimateNodeId:value,code:node.code,description:node.name,quantity:node.quantity||1,unit:node.unit||'adet'})}}}/></Form.Item><div className="kps-form-grid"><Form.Item name={[field.name,'code']} label={locale==='TR'?'Kalem kodu':'Line code'} rules={[{required:true}]}><Input/></Form.Item><Form.Item name={[field.name,'description']} label={locale==='TR'?'Malzeme / hizmet tanımı':'Material / service description'} rules={[{required:true}]}><Input/></Form.Item></div><div className="kps-req-line-grid"><Form.Item name={[field.name,'quantity']} label={c.requestedQty} rules={[{required:true}]}><InputNumber min={0.001}/></Form.Item><Form.Item name={[field.name,'unit']} label={locale==='TR'?'Birim':'Unit'} rules={[{required:true}]}><Select options={unitOptions.map(value=>({value,label:value}))}/></Form.Item><Form.Item name={[field.name,'neededDate']} label={c.needed} rules={[{required:true}]}><DatePicker format="DD.MM.YYYY"/></Form.Item></div><Form.Item name={[field.name,'technicalNote']} label={locale==='TR'?'Teknik şart / açıklama':'Technical requirement'}><Input.TextArea rows={2}/></Form.Item></section>})}<Button block icon={<PlusOutlined/>} onClick={()=>add({quantity:1,unit:'adet',neededDate:form.getFieldValue('neededDate')||dayjs().add(21,'day')})}>{locale==='TR'?'Talep kalemi ekle':'Add Requisition Line'}</Button></div>}</Form.List>
    </Form></Drawer>

    <Drawer open={offerDrawerOpen} onClose={()=>setOfferDrawerOpen(false)} width={820} className="kps-project-drawer kps-offer-editor" destroyOnClose title={<div><span>SUPPLIER BID REGISTER</span><b>{editingOffer?(locale==='TR'?'Teklifi düzenle':'Edit Supplier Bid'):(locale==='TR'?'Yeni tedarikçi teklifi':'New Supplier Bid')}</b></div>} extra={<Space><Button onClick={()=>setOfferDrawerOpen(false)}>{c.cancel}</Button><Button type="primary" onClick={()=>offerForm.submit()}>{c.save}</Button></Space>}><Form form={offerForm} layout="vertical" requiredMark="optional" onFinish={saveOffer}>
      <div className="kps-offer-context"><span>{selectedRequest?.code}</span><b>{selectedRequest?.title}</b><small>{locale==='TR'?'Teklifte her talep kalemi ayrı fiyatlandırılır; teklif verilmeyen kalemlerde fiyatı boş bırakmayın.':'Each requisition line is priced separately; enter zero only when the supplier has not quoted that line.'}</small></div>
      <div className="kps-form-section"><span>01 / COMMERCIAL TERMS</span><p>{locale==='TR'?'Tedarikçi, geçerlilik ve teslim koşulları.':'Supplier, validity and delivery conditions.'}</p></div>
      <div className="kps-form-grid"><Form.Item name="supplier" label={locale==='TR'?'Tedarikçi':'Supplier'} rules={[{required:true}]}><Input/></Form.Item><Form.Item name="offerNo" label={locale==='TR'?'Teklif numarası':'Bid reference'} rules={[{required:true}]}><Input/></Form.Item></div>
      <div className="kps-offer-commercial-grid"><Form.Item name="currency" label={locale==='TR'?'Para birimi':'Currency'} rules={[{required:true}]}><Select disabled={requestOffers.length>0&&!editingOffer} options={['TRY','USD','EUR'].map(value=>({value,label:value}))}/></Form.Item><Form.Item name="paymentTerm" label={locale==='TR'?'Ödeme koşulu':'Payment term'} rules={[{required:true}]}><Input placeholder={locale==='TR'?'45 gün':'45 days'}/></Form.Item><Form.Item name="validityDate" label={locale==='TR'?'Geçerlilik tarihi':'Valid until'} rules={[{required:true}]}><DatePicker format="DD.MM.YYYY"/></Form.Item><Form.Item name="score" label={locale==='TR'?'Tedarikçi skoru':'Supplier score'} rules={[{required:true}]}><InputNumber min={0} max={100} addonAfter="/100"/></Form.Item></div>
      <Form.Item name="deliveryTerm" label={locale==='TR'?'Teslim şekli':'Delivery term'} rules={[{required:true}]}><Select options={[{value:'Şantiye teslim',label:locale==='TR'?'Şantiye teslim':'Delivered at Site'},{value:'Depo teslim',label:locale==='TR'?'Depo teslim':'Warehouse Delivery'},{value:'Fabrika teslim',label:locale==='TR'?'Fabrika teslim':'Ex Works'}]}/></Form.Item>
      <div className="kps-form-section"><span>02 / BID LINES</span><p>{locale==='TR'?'Fiyat, teklif edilen kapasite, termin ve teknik uygunluk kalem bazında değerlendirilir.':'Price, offered capacity, lead time and technical compliance are evaluated by line.'}</p></div>
      <Form.List name="lines">{fields=><div className="kps-offer-lines">{fields.map((field,index)=>{const requestLine=selectedRequest?.lines[index];return <section key={field.key}><header><span>{requestLine?.code}</span><b>{requestLine?.description}</b><small>{requestLine?.quantity.toLocaleString(locale==='TR'?'tr-TR':'en-US')} {requestLine?.unit}</small></header><Form.Item name={[field.name,'requisitionLineId']} hidden><Input/></Form.Item><div className="kps-offer-line-grid"><Form.Item name={[field.name,'unitPrice']} label={c.unitPrice} rules={[{required:true}]}><InputNumber min={0} precision={2} addonAfter={watchedOfferCurrency}/></Form.Item><Form.Item name={[field.name,'offeredQuantity']} label={locale==='TR'?'Teklif miktarı':'Offered quantity'} rules={[{required:true}]}><InputNumber min={0} addonAfter={requestLine?.unit}/></Form.Item><Form.Item name={[field.name,'leadDays']} label={locale==='TR'?'Termin (gün)':'Lead time (days)'} rules={[{required:true}]}><InputNumber min={0}/></Form.Item><Form.Item name={[field.name,'technicalStatus']} label={c.technical} rules={[{required:true}]}><Select options={['Uygun','Koşullu','Uygun Değil'].map(value=>({value,label:translateTechnical(value,locale)}))}/></Form.Item></div></section>})}</div>}</Form.List>
    </Form></Drawer>

    <Modal open={!!orderDetail} onCancel={()=>setOrderDetail(null)} footer={<Button onClick={()=>setOrderDetail(null)}>{locale==='TR'?'Kapat':'Close'}</Button>} width={860} title={c.orderDetail} className="kps-order-modal">{orderDetail&&<div className="kps-order-detail"><header><div><span>{orderDetail.code}</span><h2>{orderDetail.supplier}</h2><p>{projects.find(project=>project.id===orderDetail.projectId)?.name}</p></div><div><Select value={orderDetail.status} onChange={updateOrderStatus} options={(['Onay Bekliyor','Tedarikçiye İletildi','Kısmi Teslim','Tamamlandı'] as PurchaseOrder['status'][]).map(value=>({value,label:translateOrderStatus(value,locale)}))}/><b>{formatMoney(orderDetail.total,locale)}</b></div></header><section><span>{c.decisionNote}</span><p>{orderDetail.decisionNote}</p></section><Table rowKey="id" pagination={false} dataSource={orderDetail.lines} columns={[{title:c.requestedLine,dataIndex:'description'},{title:c.quantity,dataIndex:'quantity',align:'right'},{title:locale==='TR'?'Birim':'Unit',dataIndex:'unit'},{title:c.unitPrice,dataIndex:'unitPrice',align:'right',render:(value:number)=>formatMoney(value,locale)},{title:c.lineTotal,dataIndex:'amount',align:'right',render:(value:number)=><b>{formatMoney(value,locale)}</b>}]} scroll={{x:700}}/></div>}</Modal>
  </div>
}
