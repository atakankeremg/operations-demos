import React, { useEffect, useMemo, useState } from 'react'
import App from 'antd/es/app'
import Button from 'antd/es/button'
import Drawer from 'antd/es/drawer'
import Empty from 'antd/es/empty'
import Form from 'antd/es/form'
import Input from 'antd/es/input'
import InputNumber from 'antd/es/input-number'
import Modal from 'antd/es/modal'
import Progress from 'antd/es/progress'
import Segmented from 'antd/es/segmented'
import Select from 'antd/es/select'
import Space from 'antd/es/space'
import Table from 'antd/es/table'
import Tabs from 'antd/es/tabs'
import Tag from 'antd/es/tag'
import type { TableColumnsType } from 'antd'
import {
  ApartmentOutlined,
  ArrowLeftOutlined,
  CalendarOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  SearchOutlined,
  FileSearchOutlined,
  FolderAddOutlined,
  FundOutlined,
  PlusOutlined
} from '@ant-design/icons'
import { seedEstimates, unitOptions } from './discoveryData'
import type { Estimate, EstimateNode, EstimateNodeFormValues, EstimateStatus, ProcurementState, Project } from './types'
import { scenarioDay } from './scenarioDate'

type Locale = 'TR' | 'EN'
type EstimateRow = EstimateNode & { children?: EstimateRow[]; amount: number; weightedProgress: number }
type EstimateFormValues = Pick<Estimate, 'projectId' | 'code' | 'name' | 'estimateType' | 'basisDate' | 'validUntil' | 'currency' | 'preparedBy' | 'approvedBy' | 'contingencyRate' | 'description'>

const storageKey = 'kapsam-estimates-v1'
const procurementStates: ProcurementState[] = ['Planlanmadı', 'Talep açıldı', 'Teklif toplandı', 'Siparişe bağlandı']
const statusColors: Record<EstimateStatus, string> = { Taslak:'default', Kontrolde:'gold', Onaylı:'green' }

const copy = {
  TR: {
    title:'Keşif ve iş kırılımı', description:'Grup zorunluluğu olmadan, sınırsız seviyede iş kırılımı ve maliyet kontrolü.',
    project:'Proje', estimate:'Keşif seti', revision:'Yeni revizyon', addGroup:'İş grubu ekle', addItem:'Kalem ekle',
    breakdown:'Keşif cetveli', report:'İlerleme ve maliyet raporu', total:'Keşif toplamı', items:'Toplam kalem',
    committed:'Siparişe bağlı', unplanned:'Planlanmamış tutar', progress:'Ağırlıklı ilerleme', code:'Poz / kod', descriptionLabel:'İş kalemi',
    quantity:'Miktar', unit:'Birim', unitPrice:'Birim fiyat', amount:'Tutar', supplier:'Taşeron / tedarikçi', procurement:'Tedarik durumu', actions:'İşlemler',
    search:'Poz kodu veya iş kalemi ara', all:'Tüm kalemler', save:'Kaydet', cancel:'Vazgeç', edit:'Düzenle', delete:'Sil', detail:'Kalem detayı',
    group:'İş grubu', item:'İş kalemi', parent:'Bağlı olduğu grup', root:'Ana seviyede / bağımsız', notes:'Teknik açıklama', status:'Keşif durumu',
    register:'Ana keşifler', registerDescription:'Her ana keşif kendi kimliği, revizyon tabanı ve ağaç yapısındaki keşif kalemleriyle ayrı yönetilir.', newEstimate:'Yeni ana keşif', openEstimate:'Keşfi aç', backToRegister:'Ana keşiflere dön'
  },
  EN: {
    title:'Estimate & work breakdown', description:'Unlimited work breakdown and cost control with optional grouping.',
    project:'Project', estimate:'Estimate set', revision:'Create Revision', addGroup:'Add Work Group', addItem:'Add Line Item',
    breakdown:'Estimate Schedule', report:'Progress & Cost Report', total:'Estimate total', items:'Line items',
    committed:'Order committed', unplanned:'Unplanned value', progress:'Weighted progress', code:'BoQ code', descriptionLabel:'Work item',
    quantity:'Quantity', unit:'Unit', unitPrice:'Unit price', amount:'Amount', supplier:'Subcontractor / supplier', procurement:'Procurement status', actions:'Actions',
    search:'Search code or work item', all:'All items', save:'Save', cancel:'Cancel', edit:'Edit', delete:'Delete', detail:'Line item details',
    group:'Work group', item:'Line item', parent:'Parent group', root:'Top level / standalone', notes:'Technical description', status:'Estimate status',
    register:'Main Estimates', registerDescription:'Each main estimate is managed separately with its identity, revision baseline and hierarchical line items.', newEstimate:'New Main Estimate', openEstimate:'Open Estimate', backToRegister:'Back to Main Estimates'
  }
} as const

const translateStatus = (status: EstimateStatus, locale: Locale) => locale === 'TR' ? status : ({ Taslak:'Draft', Kontrolde:'Under Review', Onaylı:'Approved' })[status]
const translateProcurement = (status: ProcurementState | undefined, locale: Locale) => locale === 'TR' ? (status || 'Planlanmadı') : ({ 'Planlanmadı':'Not Planned', 'Talep açıldı':'Requisition Open', 'Teklif toplandı':'Quotes Received', 'Siparişe bağlandı':'Order Committed' })[status || 'Planlanmadı']
const estimateTypeLabel = (value: string | undefined, locale: Locale) => { const type = value || 'Uygulama Keşfi'; return locale === 'TR' ? type : ({ 'Uygulama Keşfi':'Execution Estimate', 'Teklif Keşfi':'Tender Estimate', 'Kontrol Keşfi':'Control Estimate' } as Record<string,string>)[type] || type }
const formatMoney = (value: number, locale: Locale, compact = false) => new Intl.NumberFormat(locale === 'TR' ? 'tr-TR' : 'en-US', { style:'currency', currency:'TRY', notation:compact ? 'compact' : 'standard', maximumFractionDigits:compact ? 1 : 2 }).format(value)

function nodeAmount(node: EstimateNode) {
  return node.kind === 'item' ? (node.quantity || 0) * (node.unitPrice || 0) : 0
}

function buildRows(nodes: EstimateNode[]): EstimateRow[] {
  const build = (parentId: string | null): EstimateRow[] => nodes.filter(node => node.parentId === parentId).sort((a,b) => a.code.localeCompare(b.code, 'tr')).map(node => {
    const children = build(node.id)
    const ownAmount = nodeAmount(node)
    const amount = node.kind === 'group' ? children.reduce((sum, child) => sum + child.amount, 0) : ownAmount
    const progressValue = node.kind === 'group'
      ? (amount ? children.reduce((sum, child) => sum + child.amount * child.weightedProgress, 0) / amount : 0)
      : (node.progress || 0)
    return { ...node, amount, weightedProgress: Math.round(progressValue), ...(children.length ? { children } : {}) }
  })
  return build(null)
}

function groupPath(group: EstimateNode, nodes: EstimateNode[]) {
  const path = [group.name]
  let parent = nodes.find(node => node.id === group.parentId)
  while (parent) { path.unshift(parent.name); parent = nodes.find(node => node.id === parent?.parentId) }
  return path.join(' / ')
}

export function DiscoveryWorkspace({ projects, locale }: { projects: Project[]; locale: Locale }) {
  const { modal, message } = App.useApp()
  const [form] = Form.useForm<EstimateNodeFormValues>()
  const [estimateForm] = Form.useForm<EstimateFormValues>()
  const [estimates, setEstimates] = useState<Estimate[]>(() => {
    try { const stored = localStorage.getItem(storageKey); return stored ? JSON.parse(stored) as Estimate[] : seedEstimates } catch { return seedEstimates }
  })
  const [projectId, setProjectId] = useState(projects[0]?.id || '')
  const projectEstimates = estimates.filter(estimate => estimate.projectId === projectId)
  const [estimateId, setEstimateId] = useState(projectEstimates[0]?.id || '')
  const [workspaceOpen, setWorkspaceOpen] = useState(() => location.hash.split('/')[4] === 'workspace')
  const [estimateEditorOpen, setEstimateEditorOpen] = useState(false)
  const [editingEstimate, setEditingEstimate] = useState<Estimate | null>(null)
  const [search, setSearch] = useState('')
  const [scope, setScope] = useState<'all' | 'unplanned' | 'open'>('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingNode, setEditingNode] = useState<EstimateNode | null>(null)
  const [creatingKind, setCreatingKind] = useState<'group' | 'item'>('item')
  const [detailNode, setDetailNode] = useState<EstimateNode | null>(null)
  const [insight, setInsight] = useState<'total' | 'committed' | 'unplanned' | 'progress' | null>(null)
  const c = copy[locale]

  const activeEstimate = estimates.find(estimate => estimate.id === estimateId) || projectEstimates[0]
  const activeProject = projects.find(project => project.id === projectId)
  const nodes = activeEstimate?.nodes || []
  const itemNodes = nodes.filter(node => node.kind === 'item')
  const total = itemNodes.reduce((sum, node) => sum + nodeAmount(node), 0)
  const committed = itemNodes.filter(node => node.procurementState === 'Siparişe bağlandı').reduce((sum,node) => sum + nodeAmount(node), 0)
  const unplanned = itemNodes.filter(node => !node.procurementState || node.procurementState === 'Planlanmadı').reduce((sum,node) => sum + nodeAmount(node), 0)
  const weightedProgress = total ? Math.round(itemNodes.reduce((sum,node) => sum + nodeAmount(node) * (node.progress || 0), 0) / total) : 0
  const filteredNodes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale === 'TR' ? 'tr-TR' : 'en-US')
    if (!query && scope === 'all') return nodes
    const matches = nodes.filter(node => node.kind === 'item' &&
      (!query || `${node.code} ${node.name} ${node.subcontractor || ''}`.toLocaleLowerCase(locale === 'TR' ? 'tr-TR' : 'en-US').includes(query)) &&
      (scope === 'all' || (scope === 'unplanned' && (!node.procurementState || node.procurementState === 'Planlanmadı')) || (scope === 'open' && node.procurementState !== 'Siparişe bağlandı')))
    const keep = new Set(matches.map(node => node.id))
    matches.forEach(node => { let parent = nodes.find(candidate => candidate.id === node.parentId); while(parent){ keep.add(parent.id); parent = nodes.find(candidate => candidate.id === parent?.parentId) } })
    return nodes.filter(node => keep.has(node.id))
  }, [locale, nodes, scope, search])
  const rows = useMemo(() => buildRows(filteredNodes), [filteredNodes])
  const forbiddenParentIds = useMemo(() => {
    if (!editingNode || editingNode.kind !== 'group') return new Set<string>()
    const blocked = new Set([editingNode.id]); let changed = true
    while (changed) { changed = false; nodes.forEach(node => { if (node.parentId && blocked.has(node.parentId) && !blocked.has(node.id)) { blocked.add(node.id); changed = true } }) }
    return blocked
  }, [editingNode, nodes])

  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(estimates)) }, [estimates])
  useEffect(() => {
    const routeEstimateId = location.hash.split('/')[5]
    const routeEstimate = routeEstimateId ? estimates.find(estimate => estimate.id === routeEstimateId) : undefined
    if (routeEstimate) { setProjectId(routeEstimate.projectId); setEstimateId(routeEstimate.id); setWorkspaceOpen(true) }
  }, [])
  useEffect(() => {
    const next = estimates.find(estimate => estimate.projectId === projectId)
    if (next && !estimates.some(estimate => estimate.id === estimateId && estimate.projectId === projectId)) setEstimateId(next.id)
  }, [estimateId, estimates, projectId])

  const updateNode = (id: string, patch: Partial<EstimateNode>) => setEstimates(current => current.map(estimate => estimate.id === activeEstimate?.id ? { ...estimate, updatedAt:scenarioDay(), nodes:estimate.nodes.map(node => node.id === id ? { ...node, ...patch } : node) } : estimate))
  const openCreate = (kind: 'group' | 'item', parentId: string | null = null) => {
    setEditingNode(null); setCreatingKind(kind); form.resetFields();
    form.setFieldsValue({ kind, parentId, unit:'adet', quantity:kind === 'item' ? 1 : undefined, unitPrice:kind === 'item' ? 0 : undefined, progress:0, procurementState:'Planlanmadı' })
    setEditorOpen(true)
  }
  const openEdit = (node: EstimateNode) => { setEditingNode(node); setCreatingKind(node.kind); form.setFieldsValue(node); setEditorOpen(true) }
  const saveNode = (values: EstimateNodeFormValues) => {
    if (!activeEstimate) return
    const normalized: EstimateNode = { ...values, id:editingNode?.id || `est-node-${Date.now()}`, parentId:values.parentId || null, kind:creatingKind }
    setEstimates(current => current.map(estimate => estimate.id === activeEstimate.id ? { ...estimate, updatedAt:scenarioDay(), nodes:editingNode ? estimate.nodes.map(node => node.id === editingNode.id ? normalized : node) : [...estimate.nodes, normalized] } : estimate))
    setEditorOpen(false); message.success(locale === 'TR' ? 'Keşif kaydı güncellendi.' : 'Estimate record updated.')
  }
  const deleteNode = (node: EstimateNode) => modal.confirm({
    title:locale === 'TR' ? `${node.name} silinsin mi?` : `Delete ${node.name}?`,
    content:node.kind === 'group' ? (locale === 'TR' ? 'Grubun altındaki tüm grup ve kalemler de kaldırılır.' : 'All nested groups and line items will also be removed.') : undefined,
    okText:c.delete, okButtonProps:{ danger:true }, cancelText:c.cancel,
    onOk:() => {
      const removeIds = new Set([node.id]); let changed = true
      while(changed){ changed = false; nodes.forEach(candidate => { if(candidate.parentId && removeIds.has(candidate.parentId) && !removeIds.has(candidate.id)){ removeIds.add(candidate.id); changed = true } }) }
      setEstimates(current => current.map(estimate => estimate.id === activeEstimate?.id ? { ...estimate, nodes:estimate.nodes.filter(candidate => !removeIds.has(candidate.id)) } : estimate))
    }
  })
  const createRevision = () => {
    if (!activeEstimate) return
    const nextRevision = Math.max(...projectEstimates.map(estimate => estimate.revision), 0) + 1
    const stamp = Date.now()
    const revised: Estimate = { ...activeEstimate, id:`${activeEstimate.id.split('-r')[0]}-r${nextRevision}-${stamp}`, revision:nextRevision, status:'Taslak', updatedAt:scenarioDay(), nodes:activeEstimate.nodes.map(node => ({ ...node, id:`${node.id}-r${nextRevision}-${stamp}`, parentId:node.parentId ? `${node.parentId}-r${nextRevision}-${stamp}` : null })) }
    setEstimates(current => [...current, revised]); setEstimateId(revised.id); message.success(locale === 'TR' ? `R${nextRevision} revizyonu oluşturuldu.` : `Revision R${nextRevision} created.`)
  }
  const openEstimate = (estimate: Estimate) => {
    setProjectId(estimate.projectId)
    setEstimateId(estimate.id)
    setWorkspaceOpen(true)
    history.replaceState({}, '', `#/demo/atlas/discoveries/workspace/${estimate.id}`)
  }
  const closeEstimate = () => {
    setWorkspaceOpen(false)
    history.replaceState({}, '', '#/demo/atlas/discoveries')
  }
  const openEstimateEditor = (estimate?: Estimate) => {
    setEditingEstimate(estimate || null)
    estimateForm.resetFields()
    estimateForm.setFieldsValue(estimate ? {
      projectId:estimate.projectId, code:estimate.code, name:estimate.name, estimateType:estimate.estimateType || 'Uygulama Keşfi', basisDate:estimate.basisDate || estimate.updatedAt,
      validUntil:estimate.validUntil, currency:estimate.currency || 'TRY', preparedBy:estimate.preparedBy, approvedBy:estimate.approvedBy,
      contingencyRate:estimate.contingencyRate || 0, description:estimate.description
    } : { projectId, code:`KFS-${new Date().getFullYear()}-${String(estimates.length + 1).padStart(2,'0')}`, name:locale === 'TR' ? 'Ana Uygulama Keşfi' : 'Main Execution Estimate', estimateType:'Uygulama Keşfi', basisDate:scenarioDay(), currency:'TRY', preparedBy:'Demo Kullanıcı 1', contingencyRate:5 })
    setEstimateEditorOpen(true)
  }
  const saveEstimate = (values: EstimateFormValues) => {
    if (editingEstimate) {
      setEstimates(current => current.map(estimate => estimate.id === editingEstimate.id ? { ...estimate, ...values, updatedAt:scenarioDay() } : estimate))
      message.success(locale === 'TR' ? 'Ana keşif bilgileri güncellendi.' : 'Main estimate details updated.')
    } else {
      const created: Estimate = { id:`est-${Date.now()}`, ...values, revision:1, status:'Taslak', updatedAt:scenarioDay(), nodes:[] }
      setEstimates(current => [created, ...current]); setProjectId(created.projectId); setEstimateId(created.id)
      message.success(locale === 'TR' ? 'Ana keşif oluşturuldu.' : 'Main estimate created.')
    }
    setEstimateEditorOpen(false)
  }
  const deleteEstimate = (estimate: Estimate) => modal.confirm({
    title:locale === 'TR' ? `${estimate.name} silinsin mi?` : `Delete ${estimate.name}?`,
    content:locale === 'TR' ? `${estimate.nodes.filter(node => node.kind === 'item').length} keşif kalemi de kaldırılır.` : `${estimate.nodes.filter(node => node.kind === 'item').length} estimate line items will also be removed.`,
    okText:c.delete, okButtonProps:{danger:true}, cancelText:c.cancel,
    onOk:() => setEstimates(current => current.filter(item => item.id !== estimate.id))
  })
  const columns: TableColumnsType<EstimateRow> = [
    { title:c.code, dataIndex:'code', key:'code', width:118, render:(value,row) => <span className={`kps-est-code ${row.kind}`}>{row.kind === 'group' ? <ApartmentOutlined /> : null}{value}</span> },
    { title:c.descriptionLabel, dataIndex:'name', key:'name', render:(value,row) => <button className="kps-est-name" onClick={() => row.kind === 'item' ? setDetailNode(row) : undefined}><b>{value}</b>{row.description && <small>{row.description}</small>}</button> },
    { title:c.quantity, key:'quantity', width:104, align:'right', render:(_,row) => row.kind === 'item' ? <InputNumber value={row.quantity} min={0} controls={false} onClick={event => event.stopPropagation()} onChange={value => updateNode(row.id,{quantity:Number(value || 0)})} /> : null },
    { title:c.unit, dataIndex:'unit', key:'unit', width:64, align:'center' },
    { title:c.unitPrice, key:'unitPrice', width:124, align:'right', render:(_,row) => row.kind === 'item' ? <InputNumber value={row.unitPrice} min={0} controls={false} formatter={value => Number(value || 0).toLocaleString('tr-TR')} parser={value => Number(String(value || '').replace(/\./g,'')) as 0} onChange={value => updateNode(row.id,{unitPrice:Number(value || 0)})} /> : null },
    { title:c.amount, dataIndex:'amount', key:'amount', width:140, align:'right', render:(value,row) => <b className={row.kind === 'group' ? 'kps-est-group-total' : ''}>{formatMoney(value,locale)}</b> },
    { title:c.progress, key:'progress', width:140, render:(_,row) => <div className="kps-est-progress"><Progress percent={row.weightedProgress} showInfo={false} strokeColor={row.weightedProgress > 60 ? '#2b6f69' : '#b2843f'} /><b>{row.weightedProgress}%</b></div> },
    { title:c.procurement, key:'procurement', width:150, render:(_,row) => row.kind === 'item' ? <Tag className={`kps-proc-state state-${procurementStates.indexOf(row.procurementState || 'Planlanmadı')}`}>{translateProcurement(row.procurementState,locale)}</Tag> : null },
    { title:'', key:'actions', width:108, fixed:'right', render:(_,row) => <Space size={2} onClick={event => event.stopPropagation()}>{row.kind === 'group' && <Button type="text" icon={<PlusOutlined />} onClick={() => openCreate('item',row.id)} aria-label={c.addItem} />}<Button type="text" icon={<EditOutlined />} onClick={() => openEdit(row)} aria-label={c.edit} /><Button danger type="text" icon={<DeleteOutlined />} onClick={() => deleteNode(row)} aria-label={c.delete} /></Space> }
  ]

  const estimateDrawer = <Drawer open={estimateEditorOpen} onClose={() => setEstimateEditorOpen(false)} width={680} className="kps-project-drawer kps-main-estimate-editor" destroyOnClose title={<div><span>MAIN ESTIMATE MASTER</span><b>{editingEstimate ? c.edit : c.newEstimate}</b></div>} extra={<Space><Button onClick={() => setEstimateEditorOpen(false)}>{c.cancel}</Button><Button type="primary" onClick={() => estimateForm.submit()}>{c.save}</Button></Space>}>
    <Form form={estimateForm} layout="vertical" requiredMark="optional" onFinish={saveEstimate}>
      <div className="kps-form-section"><span>01 / {locale === 'TR' ? 'KEŞİF KİMLİĞİ' : 'ESTIMATE IDENTITY'}</span><p>{locale === 'TR' ? 'Keşfin proje, kapsam ve revizyon kontrol temelini tanımlayın.' : 'Define the project, scope and revision control baseline.'}</p></div>
      <div className="kps-form-grid"><Form.Item name="projectId" label={c.project} rules={[{required:true}]}><Select options={projects.map(project => ({value:project.id,label:`${project.code} · ${project.name}`}))} /></Form.Item><Form.Item name="code" label={locale === 'TR' ? 'Keşif kodu' : 'Estimate code'} rules={[{required:true}]}><Input /></Form.Item></div>
      <Form.Item name="name" label={locale === 'TR' ? 'Ana keşif adı' : 'Main estimate name'} rules={[{required:true}]}><Input /></Form.Item>
      <div className="kps-form-grid"><Form.Item name="estimateType" label={locale === 'TR' ? 'Keşif türü' : 'Estimate type'}><Select options={(['Uygulama Keşfi','Teklif Keşfi','Kontrol Keşfi'] as const).map(value => ({value,label:locale === 'TR' ? value : ({'Uygulama Keşfi':'Execution Estimate','Teklif Keşfi':'Tender Estimate','Kontrol Keşfi':'Control Estimate'})[value]}))} /></Form.Item><Form.Item name="currency" label={locale === 'TR' ? 'Para birimi' : 'Currency'}><Select options={['TRY','USD','EUR'].map(value => ({value,label:value}))} /></Form.Item></div>
      <Form.Item name="description" label={locale === 'TR' ? 'Kapsam açıklaması' : 'Scope description'}><Input.TextArea rows={4} maxLength={600} showCount /></Form.Item>
      <div className="kps-form-section"><span>02 / {locale === 'TR' ? 'MALİYET TABANI VE SORUMLULUK' : 'COST BASIS & OWNERSHIP'}</span><p>{locale === 'TR' ? 'Fiyatların baz tarihi, geçerlilik süresi ve kontrol sorumlularını kaydedin.' : 'Record pricing basis, validity and control owners.'}</p></div>
      <div className="kps-form-grid"><Form.Item name="basisDate" label={locale === 'TR' ? 'Fiyat baz tarihi' : 'Pricing basis date'} rules={[{required:true}]}><Input placeholder="DD.MM.YYYY" /></Form.Item><Form.Item name="validUntil" label={locale === 'TR' ? 'Geçerlilik tarihi' : 'Valid until'}><Input placeholder="DD.MM.YYYY" /></Form.Item></div>
      <div className="kps-form-grid"><Form.Item name="preparedBy" label={locale === 'TR' ? 'Hazırlayan' : 'Prepared by'} rules={[{required:true}]}><Input /></Form.Item><Form.Item name="approvedBy" label={locale === 'TR' ? 'Kontrol / onay sorumlusu' : 'Reviewer / approver'}><Input /></Form.Item></div>
      <Form.Item name="contingencyRate" label={locale === 'TR' ? 'Öngörülmeyen gider payı (%)' : 'Contingency (%)'}><InputNumber min={0} max={100} precision={1} /></Form.Item>
    </Form>
  </Drawer>

  if (!workspaceOpen) return <div className="kps-module-page kps-estimate-register">
    <div className="kps-page-heading compact"><div><span>ESTIMATE REGISTER / COST BASELINES</span><h1>{c.register}</h1><p>{c.registerDescription}</p></div><Button type="primary" icon={<PlusOutlined />} onClick={() => openEstimateEditor()}>{c.newEstimate}</Button></div>
    <section className="kps-est-register-command"><div><span>{locale === 'TR' ? 'PROJE KAPSAMI' : 'PROJECT SCOPE'}</span><Select value={projectId} onChange={setProjectId} options={projects.map(project => ({value:project.id,label:`${project.code} · ${project.name}`}))} /></div><div><span>{locale === 'TR' ? 'ANA KEŞİF' : 'MAIN ESTIMATES'}</span><b>{projectEstimates.length}</b><small>{locale === 'TR' ? 'revizyon tabanı' : 'revision baselines'}</small></div><div><span>{locale === 'TR' ? 'KONTROL BEKLEYEN' : 'PENDING REVIEW'}</span><b>{projectEstimates.filter(estimate => estimate.status === 'Kontrolde').length}</b><small>{locale === 'TR' ? 'iş akışında' : 'in workflow'}</small></div></section>
    <section className="kps-est-register-grid">
      {projectEstimates.map(estimate => {
        const estimateItems = estimate.nodes.filter(node => node.kind === 'item')
        const estimateTotal = estimateItems.reduce((sum,node) => sum + nodeAmount(node),0)
        const progress = estimateTotal ? Math.round(estimateItems.reduce((sum,node) => sum + nodeAmount(node) * (node.progress || 0),0) / estimateTotal) : 0
        const project = projects.find(item => item.id === estimate.projectId)
        return <article key={estimate.id} className="kps-main-estimate-card">
          <header><div><span>{estimate.code} / R{estimate.revision}</span><Tag className={`kps-est-register-status ${estimate.status.toLocaleLowerCase('tr-TR')}`}>{translateStatus(estimate.status,locale)}</Tag></div><h2>{estimate.name}</h2><p>{estimate.description || (locale === 'TR' ? 'Keşif kapsam açıklaması bekleniyor.' : 'Estimate scope description is pending.')}</p></header>
          <div className="kps-est-register-project"><FolderAddOutlined /><span><small>{locale === 'TR' ? 'BAĞLI PROJE' : 'LINKED PROJECT'}</small><b>{project?.name}</b></span></div>
          <dl><div><dt>{c.total}</dt><dd>{formatMoney(estimateTotal,locale,true)}</dd></div><div><dt>{c.items}</dt><dd>{estimateItems.length}</dd></div><div><dt>{c.progress}</dt><dd>{progress}%</dd></div></dl>
          <div className="kps-est-register-meta"><span><CalendarOutlined /> {estimate.basisDate || estimate.updatedAt}</span><span><FundOutlined /> {estimateTypeLabel(estimate.estimateType, locale)}</span><span>{locale === 'TR' ? 'Hazırlayan' : 'Prepared by'}: <b>{estimate.preparedBy}</b></span></div>
          <footer><Button onClick={() => openEstimateEditor(estimate)} icon={<EditOutlined />}>{c.edit}</Button><Button danger type="text" icon={<DeleteOutlined />} onClick={() => deleteEstimate(estimate)}>{c.delete}</Button><Button type="primary" onClick={() => openEstimate(estimate)}>{c.openEstimate} →</Button></footer>
        </article>
      })}
      {!projectEstimates.length && <Empty description={locale === 'TR' ? 'Bu proje için ana keşif bulunmuyor.' : 'No main estimate exists for this project.'}><Button type="primary" onClick={() => openEstimateEditor()}>{c.newEstimate}</Button></Empty>}
    </section>
    {estimateDrawer}
  </div>

  if (!activeEstimate || !activeProject) return <Empty description={locale === 'TR' ? 'Bu proje için keşif seti bulunamadı.' : 'No estimate set exists for this project.'} />

  const breakdown = <>
    <div className="kps-est-toolbar">
      <Input prefix={<SearchOutlined />} value={search} onChange={event => setSearch(event.target.value)} allowClear placeholder={c.search} />
      <Segmented value={scope} onChange={value => setScope(value as typeof scope)} options={[{value:'all',label:c.all},{value:'open',label:locale==='TR'?'Tedariki açık':'Open Procurement'},{value:'unplanned',label:locale==='TR'?'Planlanmamış':'Unplanned'}]} />
      <span>{itemNodes.length} {locale === 'TR' ? 'kalem' : 'items'}</span>
    </div>
    <div className="kps-est-grid"><Table rowKey="id" columns={columns} dataSource={rows} pagination={false} scroll={{x:1080,y:460}} expandable={{defaultExpandAllRows:true,indentSize:19}} locale={{emptyText:<Empty description={locale==='TR'?'Filtreye uygun kalem yok.':'No matching items.'} />}} /></div>
  </>

  const report = <div className="kps-est-report">
    <section className="kps-est-report-hero"><div><span>COST & PROGRESS / R{activeEstimate.revision}</span><h2>{activeProject.name}</h2><p>{locale === 'TR' ? 'Keşif tutarı, tedarik taahhüdü ve sahadaki ağırlıklı gerçekleşme aynı maliyet tabanından hesaplanır.' : 'Estimate value, procurement commitment and weighted field progress are calculated from the same cost baseline.'}</p></div><div className="kps-est-donut" style={{'--value':`${weightedProgress * 3.6}deg`} as React.CSSProperties}><b>{weightedProgress}%</b><span>{c.progress}</span></div></section>
    <section className="kps-est-report-kpis"><article><span>{c.total}</span><b>{formatMoney(total,locale,true)}</b><small>{itemNodes.length} {locale==='TR'?'maliyet kalemi':'cost items'}</small></article><article><span>{c.committed}</span><b>{formatMoney(committed,locale,true)}</b><small>{total ? Math.round(committed/total*100) : 0}% {locale==='TR'?'ticari kapsama':'commercial coverage'}</small></article><article><span>{c.unplanned}</span><b>{formatMoney(unplanned,locale,true)}</b><small>{locale==='TR'?'Talep veya sipariş bağı yok':'No requisition or order link'}</small></article></section>
    <section className="kps-est-group-analysis"><header><div><span>WORK PACKAGE ANALYSIS</span><h3>{locale==='TR'?'İş grubu maliyet dağılımı':'Work package cost distribution'}</h3></div><b>{formatMoney(total,locale)}</b></header>{buildRows(nodes).map((row,index) => <article key={row.id}><span>{String(index+1).padStart(2,'0')}</span><div><b>{row.name}</b><small>{row.children?.length || 0} {locale==='TR'?'alt kayıt':'child records'}</small></div><strong>{formatMoney(row.amount,locale)}</strong><div className="kps-est-share"><i style={{width:`${total ? row.amount/total*100 : 0}%`}}></i></div><em>{total ? Math.round(row.amount/total*100) : 0}%</em></article>)}</section>
  </div>

  return <div className="kps-module-page kps-estimate-workspace">
    <button type="button" className="kps-est-back" onClick={closeEstimate}><ArrowLeftOutlined /> {c.backToRegister}</button>
    <div className="kps-page-heading compact"><div><span>{activeEstimate.code} / R{activeEstimate.revision} · ESTIMATE CONTROL</span><h1>{activeEstimate.name}</h1><p>{activeEstimate.description || c.description}</p></div><Space wrap><Button icon={<EditOutlined />} onClick={() => openEstimateEditor(activeEstimate)}>{locale === 'TR' ? 'Keşif bilgileri' : 'Estimate Details'}</Button><Button icon={<FolderAddOutlined />} onClick={() => openCreate('group')}>{c.addGroup}</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate('item')}>{c.addItem}</Button></Space></div>
    <section className="kps-est-master-data"><div><span>{locale === 'TR' ? 'BAĞLI PROJE' : 'LINKED PROJECT'}</span><b>{activeProject.code} · {activeProject.name}</b><small>{activeProject.city} / {activeProject.district}</small></div><div><span>{locale === 'TR' ? 'KEŞİF TÜRÜ' : 'ESTIMATE TYPE'}</span><b>{estimateTypeLabel(activeEstimate.estimateType, locale)}</b><small>{locale === 'TR' ? 'Fiyat baz tarihi' : 'Pricing basis'}: {activeEstimate.basisDate || activeEstimate.updatedAt}</small></div><div><span>{locale === 'TR' ? 'SORUMLULUK' : 'OWNERSHIP'}</span><b>{activeEstimate.preparedBy}</b><small>{locale === 'TR' ? 'Kontrol' : 'Review'}: {activeEstimate.approvedBy || '—'}</small></div><div><span>{locale === 'TR' ? 'MALİYET PARAMETRESİ' : 'COST PARAMETER'}</span><b>{activeEstimate.currency || 'TRY'} · {locale === 'TR' ? `%${activeEstimate.contingencyRate || 0}` : `${activeEstimate.contingencyRate || 0}%`}</b><small>{locale === 'TR' ? 'Öngörülmeyen gider payı' : 'Contingency allowance'}</small></div></section>
    <section className="kps-est-context">
      <label><span>{c.estimate}</span><Select value={activeEstimate.id} onChange={value => { const estimate = estimates.find(item => item.id === value); if (estimate) openEstimate(estimate) }} options={projectEstimates.map(estimate => ({value:estimate.id,label:`${estimate.code} · R${estimate.revision} · ${estimate.name}`}))} /></label>
      <div><span>{c.status}</span><Select value={activeEstimate.status} onChange={(value:EstimateStatus) => setEstimates(current => current.map(estimate => estimate.id === activeEstimate.id ? {...estimate,status:value} : estimate))} options={(Object.keys(statusColors) as EstimateStatus[]).map(status => ({value:status,label:translateStatus(status,locale)}))} /></div>
      <Button icon={<CopyOutlined />} onClick={createRevision}>{c.revision}</Button>
    </section>
    <section className="kps-est-summary">
      {([
        ['total',c.total,formatMoney(total,locale,true),`${itemNodes.length} ${locale==='TR'?'aktif kalem':'active items'}`],
        ['committed',c.committed,formatMoney(committed,locale,true),`${total ? Math.round(committed/total*100) : 0}%`],
        ['unplanned',c.unplanned,formatMoney(unplanned,locale,true),`${itemNodes.filter(node => !node.procurementState || node.procurementState==='Planlanmadı').length} ${locale==='TR'?'kalem':'items'}`],
        ['progress',c.progress,`${weightedProgress}%`,locale==='TR'?'Maliyet ağırlıklı':'Cost weighted']
      ] as const).map(([key,label,value,note]) => <button key={key} onClick={() => setInsight(key)}><span>{label}</span><b>{value}</b><small>{note}</small><i>↗</i></button>)}
    </section>
    <Tabs className="kps-est-tabs" items={[{key:'breakdown',label:c.breakdown,children:breakdown},{key:'report',label:c.report,children:report}]} />

    <Drawer open={editorOpen} onClose={() => setEditorOpen(false)} width={590} className="kps-project-drawer kps-est-editor" destroyOnClose title={<div><span>ESTIMATE LINE MASTER</span><b>{editingNode ? c.edit : creatingKind === 'group' ? c.addGroup : c.addItem}</b></div>} extra={<Space><Button onClick={() => setEditorOpen(false)}>{c.cancel}</Button><Button type="primary" onClick={() => form.submit()}>{c.save}</Button></Space>}>
      <Form form={form} layout="vertical" onFinish={saveNode} requiredMark="optional">
        <div className="kps-form-section"><span>01 / {creatingKind === 'group' ? c.group.toUpperCase() : c.item.toUpperCase()}</span><p>{creatingKind === 'group' ? (locale==='TR'?'Altında sınırsız grup veya kalem açılabilir.':'Unlimited subgroups or items can be created below it.') : (locale==='TR'?'Kalem grup altında veya doğrudan ana seviyede açılabilir.':'The item may be grouped or created directly at top level.')}</p></div>
        <div className="kps-form-grid"><Form.Item name="code" label={c.code} rules={[{required:true}]}><Input placeholder={creatingKind==='group'?'01.02':'01.02.001'} /></Form.Item><Form.Item name="parentId" label={c.parent}><Select allowClear placeholder={c.root} options={nodes.filter(node => node.kind==='group' && !forbiddenParentIds.has(node.id)).map(group => ({value:group.id,label:`${group.code} · ${groupPath(group,nodes)}`}))} /></Form.Item></div>
        <Form.Item name="name" label={creatingKind==='group'?c.group:c.descriptionLabel} rules={[{required:true}]}><Input /></Form.Item>
        <Form.Item name="description" label={c.notes}><Input.TextArea rows={3} maxLength={500} showCount /></Form.Item>
        {creatingKind === 'item' && <><div className="kps-form-section"><span>02 / QUANTITY & COST</span><p>{locale==='TR'?'Miktar ile birim fiyat çarpımı keşif tutarına anında yansır.':'Quantity and unit price immediately update the estimate value.'}</p></div><div className="kps-form-grid"><Form.Item name="quantity" label={c.quantity} rules={[{required:true}]}><InputNumber min={0} precision={3} /></Form.Item><Form.Item name="unit" label={c.unit} rules={[{required:true}]}><Select showSearch options={unitOptions.map(value=>({value,label:value}))} /></Form.Item></div><Form.Item name="unitPrice" label={c.unitPrice} rules={[{required:true}]}><InputNumber min={0} controls={false} formatter={value=>Number(value||0).toLocaleString('tr-TR')} parser={value=>Number(String(value||'').replace(/\./g,'')) as 0} addonAfter="TRY" /></Form.Item><div className="kps-form-grid"><Form.Item name="subcontractor" label={c.supplier}><Input /></Form.Item><Form.Item name="progress" label={`${c.progress} (%)`}><InputNumber min={0} max={100} /></Form.Item></div><Form.Item name="procurementState" label={c.procurement}><Select options={procurementStates.map(value=>({value,label:translateProcurement(value,locale)}))} /></Form.Item></>}
      </Form>
    </Drawer>

    <Modal open={!!detailNode} onCancel={() => setDetailNode(null)} footer={<Space><Button onClick={() => setDetailNode(null)}>{locale==='TR'?'Kapat':'Close'}</Button><Button type="primary" icon={<EditOutlined />} onClick={() => { if(detailNode){openEdit(detailNode);setDetailNode(null)} }}>{c.edit}</Button></Space>} width={720} title={c.detail} className="kps-est-detail-modal">
      {detailNode && <div className="kps-est-detail"><header><span>{detailNode.code}</span><Tag>{translateProcurement(detailNode.procurementState,locale)}</Tag><h2>{detailNode.name}</h2><p>{detailNode.description || (locale==='TR'?'Teknik açıklama girilmemiş.':'No technical description provided.')}</p></header><dl><div><dt>{c.quantity}</dt><dd>{Number(detailNode.quantity||0).toLocaleString(locale==='TR'?'tr-TR':'en-US')} {detailNode.unit}</dd></div><div><dt>{c.unitPrice}</dt><dd>{formatMoney(detailNode.unitPrice||0,locale)}</dd></div><div><dt>{c.amount}</dt><dd>{formatMoney(nodeAmount(detailNode),locale)}</dd></div><div><dt>{c.progress}</dt><dd>{detailNode.progress||0}%</dd></div><div><dt>{c.supplier}</dt><dd>{detailNode.subcontractor||'—'}</dd></div><div><dt>{c.parent}</dt><dd>{nodes.find(node=>node.id===detailNode.parentId)?.name||c.root}</dd></div></dl></div>}
    </Modal>

    <Modal open={!!insight} onCancel={() => setInsight(null)} footer={<Button onClick={() => setInsight(null)}>{locale==='TR'?'Kapat':'Close'}</Button>} title={insight ? ({total:c.total,committed:c.committed,unplanned:c.unplanned,progress:c.progress})[insight] : ''} width={640}>
      {insight && <div className="kps-est-insight"><FileSearchOutlined /><h3>{({total:formatMoney(total,locale),committed:formatMoney(committed,locale),unplanned:formatMoney(unplanned,locale),progress:`${weightedProgress}%`})[insight]}</h3><p>{({total:locale==='TR'?'Tüm aktif iş kalemlerinin miktar × birim fiyat toplamıdır. Grup satırları bu değeri tekrar toplama eklemez.':'Sum of quantity × unit price for every active line item. Group totals are not counted twice.',committed:locale==='TR'?'Siparişe bağlanan kalemlerin toplam keşif değeridir; gerçekleşen sipariş tutarı değildir.':'Estimate value of order-committed items; it is not the actual purchase order value.',unplanned:locale==='TR'?'Henüz talep, teklif veya sipariş bağlantısı bulunmayan kalemlerin toplamıdır.':'Total value of items without a requisition, quotation or order link.',progress:locale==='TR'?'Her kalemin gerçekleşme oranı kendi keşif tutarıyla ağırlıklandırılarak hesaplanır.':'Each line progress is weighted by its estimate value.'})[insight]}</p></div>}
    </Modal>
    {estimateDrawer}
  </div>
}
