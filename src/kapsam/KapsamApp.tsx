import React, { useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import dayjs, { type Dayjs } from 'dayjs'
import trTR from 'antd/locale/tr_TR'
import enUS from 'antd/locale/en_US'
import App from 'antd/es/app'
import Avatar from 'antd/es/avatar'
import Badge from 'antd/es/badge'
import Button from 'antd/es/button'
import ConfigProvider from 'antd/es/config-provider'
import DatePicker from 'antd/es/date-picker'
import Drawer from 'antd/es/drawer'
import Dropdown from 'antd/es/dropdown'
import Empty from 'antd/es/empty'
import Form from 'antd/es/form'
import Input from 'antd/es/input'
import InputNumber from 'antd/es/input-number'
import Layout from 'antd/es/layout'
import Menu from 'antd/es/menu'
import Modal from 'antd/es/modal'
import Progress from 'antd/es/progress'
import Segmented from 'antd/es/segmented'
import Select from 'antd/es/select'
import Space from 'antd/es/space'
import Table from 'antd/es/table'
import Tabs from 'antd/es/tabs'
import Tag from 'antd/es/tag'
import Tooltip from 'antd/es/tooltip'
import type { MenuProps, TableColumnsType } from 'antd'
import {
  AppstoreOutlined,
  AuditOutlined,
  BankOutlined,
  BarChartOutlined,
  BellOutlined,
  BuildOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  DeleteOutlined,
  EditOutlined,
  EnvironmentFilled,
  ExclamationCircleFilled,
  SearchOutlined,
  FileSearchOutlined,
  FolderOpenOutlined,
  MoreOutlined,
  PauseCircleFilled,
  PlusOutlined,
  ProjectOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  WarningFilled
} from '@ant-design/icons'
import { healthOptions, phaseOptions, projectTypeOptions, sampleUsers, seedProjects } from './data'
import { DiscoveryWorkspace } from './DiscoveryWorkspace'
import { FieldProgressWorkspace } from './FieldProgressWorkspace'
import { ProcurementWorkspace } from './ProcurementWorkspace'
import { ReportsWorkspace } from './ReportsWorkspace'
import { projectMapPosition } from './mapPositions'
import type { Currency, Project, ProjectFormValues, ProjectHealth, ProjectPhase } from './types'
import { scenarioDay } from './scenarioDate'

const { Header, Sider, Content } = Layout
const { RangePicker } = DatePicker
type Locale = 'TR' | 'EN'
type ViewKey = 'portfolio' | 'projects' | 'discoveries' | 'procurement' | 'field' | 'reports' | 'management'

const storageKey = 'kapsam-projects-v1'
const readProjects = () => {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return seedProjects
    const saved = JSON.parse(stored) as Project[]
    return [...saved, ...seedProjects.filter(seed => !saved.some(project => project.id === seed.id))]
  } catch {
    return seedProjects
  }
}

const text = {
  TR: {
    portfolio: 'Portföy', projects: 'Projeler', discoveries: 'Keşifler', procurement: 'Talep ve sipariş', field: 'Saha ilerleme', reports: 'Raporlar', management: 'Yönetim',
    pageTitle: 'Proje kontrol merkezi', pageDescription: 'Aktif yatırımların konum, ilerleme, maliyet ve karar durumunu tek çalışma alanından yönetin.',
    addProject: 'Proje ekle', activePortfolio: 'Aktif portföy', mapTitle: 'Türkiye proje görünümü', mapHint: 'Detay için haritadaki noktayı veya proje kartını seçin.',
    projectDetails: 'Proje detayları', edit: 'Düzenle', delete: 'Sil', cancel: 'Vazgeç', save: 'Kaydet', allProjects: 'Tüm projeler',
    budget: 'Toplam bütçe', physical: 'Fiziksel ilerleme', cost: 'Maliyet ilerlemesi', phase: 'Aşama', health: 'Sağlık', manager: 'Proje müdürü',
    openRequests: 'Açık talep', openOrders: 'Açık sipariş', openRisks: 'Açık risk', discovery: 'Keşif', overview: 'Genel bakış', team: 'Proje ekibi', documents: 'Dokümanlar',
    noData: 'Kayıt bulunamadı', portfolioSummary: 'Portföy özeti', currentDecision: 'Bugün karar bekleyenler',
    projectUnit: 'proje', criticalProjects: 'Kritik proje', demoArea: 'DEMO ÇALIŞMA ALANI', notifications: 'Bildirimler', actions: 'İşlemler',
    projectsDescription: 'Portföydeki projelerin temel kayıtlarını, aşamalarını ve sorumluluklarını yönetin.',
    managementTitle: 'Kullanıcı ve proje yetkileri', managementDescription: 'Organizasyon rolleri ile proje bazlı erişim kapsamı.', newRecord: 'Yeni kayıt', managePermissions: 'Yetkileri yönet',
    operations: 'İş yapısı', approvedBase: 'Onaylı baz bütçe', plannedStart: 'PLANLANAN BAŞLANGIÇ', plannedEnd: 'PLANLANAN BİTİŞ', actualStart: 'GERÇEK BAŞLANGIÇ', mainContractor: 'ANA YÜKLENİCİ', subPackage: 'TAŞERON PAKETİ', activeFirms: 'aktif firma',
    revisedEstimate: 'Revizyonlu keşif çalışması', awaitingQuote: 'Teklif veya onay bekleyen', inDelivery: 'Tedarik ve teslimat takibinde', openInLog: 'Proje karar defterinde açık',
    docName: 'DOKÜMAN', docCategory: 'KATEGORİ', docRevision: 'REVİZYON', docUpdated: 'GÜNCELLEME',
    deleteTitle: 'silinsin mi?', deleteBody: 'Bu işlem yalnızca demo çalışma alanındaki kaydı kaldırır.', deleteOk: 'Projeyi sil',
    searchPlaceholder: 'Proje kodu, adı, şehir veya yönetici ara', allHealth: 'Tüm sağlık durumları', mapRegions: '81 İL / COĞRAFİ PROJE DAĞILIMI', progress: 'İlerleme'
  },
  EN: {
    portfolio: 'Portfolio', projects: 'Projects', discoveries: 'Estimates', procurement: 'Requests & Orders', field: 'Field Progress', reports: 'Reports', management: 'Administration',
    pageTitle: 'Project control center', pageDescription: 'Manage location, progress, cost and decision status of active investments in one workspace.',
    addProject: 'Add Project', activePortfolio: 'Active portfolio', mapTitle: 'Türkiye project view', mapHint: 'Select a map point or project card to review details.',
    projectDetails: 'Project details', edit: 'Edit', delete: 'Delete', cancel: 'Cancel', save: 'Save', allProjects: 'All Projects',
    budget: 'Total budget', physical: 'Physical progress', cost: 'Cost progress', phase: 'Phase', health: 'Health', manager: 'Project manager',
    openRequests: 'Open requests', openOrders: 'Open orders', openRisks: 'Open risks', discovery: 'Estimate', overview: 'Overview', team: 'Project team', documents: 'Documents',
    noData: 'No records found', portfolioSummary: 'Portfolio summary', currentDecision: 'Pending decisions today',
    projectUnit: 'projects', criticalProjects: 'Critical projects', demoArea: 'DEMO WORKSPACE', notifications: 'Notifications', actions: 'Actions',
    projectsDescription: 'Manage the master records, phases and responsibilities of every project in the portfolio.',
    managementTitle: 'Users and project permissions', managementDescription: 'Organization roles and project-based access scope.', newRecord: 'New Record', managePermissions: 'Manage Permissions',
    operations: 'Work Structure', approvedBase: 'Approved baseline budget', plannedStart: 'PLANNED START', plannedEnd: 'PLANNED FINISH', actualStart: 'ACTUAL START', mainContractor: 'MAIN CONTRACTOR', subPackage: 'SUBCONTRACT PACKAGE', activeFirms: 'active firms',
    revisedEstimate: 'Estimates with revisions', awaitingQuote: 'Awaiting quote or approval', inDelivery: 'In procurement and delivery', openInLog: 'Open in the decision log',
    docName: 'DOCUMENT', docCategory: 'CATEGORY', docRevision: 'REVISION', docUpdated: 'UPDATED',
    deleteTitle: 'will be deleted?', deleteBody: 'This only removes the record from the demo workspace.', deleteOk: 'Delete Project',
    searchPlaceholder: 'Search code, project, city or manager', allHealth: 'All health statuses', mapRegions: '81 PROVINCES / GEOGRAPHIC PROJECT SPREAD', progress: 'Progress'
  }
} as const

/* Proje formu: etiketler iki dilde */
const formText = {
  TR: {
    identity: '01 / KİMLİK VE KAPSAM', identityHint: 'Projenin portföyde nasıl tanımlanacağını belirleyin.', code: 'Proje kodu', name: 'Proje adı', namePlaceholder: 'Proje adını girin', type: 'Proje türü', typePlaceholder: 'Tür seçin',
    city: 'Şehir', cityPlaceholder: 'Şehir seçin veya arayın', district: 'İlçe / saha', districtPlaceholder: 'İlçe veya saha adı',
    schedule: '02 / TAKVİM VE FİNANS', scheduleHint: 'Planlanan ve gerçekleşen kontrol temelini tanımlayın.', plannedDates: 'Planlanan proje tarihleri', actualDates: 'Gerçekleşen proje tarihleri', budget: 'Toplam bütçe', budgetPlaceholder: 'Tutar girin', currency: 'Para birimi',
    status: '03 / YÖNETİM DURUMU', statusHint: 'Aşama ve sağlık durumu birbirinden bağımsız takip edilir.', phase: 'Proje aşaması', phasePlaceholder: 'Aşama seçin', health: 'Sağlık durumu', healthPlaceholder: 'Durum seçin',
    physical: 'Fiziksel ilerleme (%)', cost: 'Maliyet ilerlemesi (%)', manager: 'Proje müdürü', managerPlaceholder: 'Müdür seçin', contractor: 'Ana yüklenici', contractorPlaceholder: 'Yüklenici firma adı', description: 'Proje açıklaması'
  },
  EN: {
    identity: '01 / IDENTITY & SCOPE', identityHint: 'Define how the project is identified in the portfolio.', code: 'Project code', name: 'Project name', namePlaceholder: 'Enter project name', type: 'Project type', typePlaceholder: 'Select type',
    city: 'City', cityPlaceholder: 'Select or search city', district: 'District / site', districtPlaceholder: 'District or site name',
    schedule: '02 / SCHEDULE & FINANCE', scheduleHint: 'Define the planned and actual control baseline.', plannedDates: 'Planned project dates', actualDates: 'Actual project dates', budget: 'Total budget', budgetPlaceholder: 'Enter amount', currency: 'Currency',
    status: '03 / MANAGEMENT STATUS', statusHint: 'Phase and health are tracked independently.', phase: 'Project phase', phasePlaceholder: 'Select phase', health: 'Health status', healthPlaceholder: 'Select status',
    physical: 'Physical progress (%)', cost: 'Cost progress (%)', manager: 'Project manager', managerPlaceholder: 'Select manager', contractor: 'Main contractor', contractorPlaceholder: 'Contractor company', description: 'Project description'
  }
} as const

const userTitleEnglish: Record<string, string> = { 'Portföy Yöneticisi': 'Portfolio Manager', 'Proje Müdürü': 'Project Manager', 'Satın Alma Uzmanı': 'Procurement Specialist' }
const userRoleEnglish: Record<string, string> = { 'Tüm projeler · Yönetim ve onay': 'All projects · Management and approval', 'Atanan projeler · Operasyon yönetimi': 'Assigned projects · Operations management', 'Atanan projeler · Talep, teklif ve sipariş': 'Assigned projects · Requisitions, bids and orders' }
const userTitle = (value: string, locale: Locale) => locale === 'EN' ? userTitleEnglish[value] || value : value
const userRole = (value: string, locale: Locale) => locale === 'EN' ? userRoleEnglish[value] || value : value
const projectTypeEnglish: Record<string, string> = { 'Endüstriyel tesis genişletme': 'Industrial facility expansion', 'Konut ve ticaret kompleksi': 'Residential and commercial complex', 'Lojistik merkezi ve depo': 'Logistics center and warehouse', 'Altyapı projesi': 'Infrastructure project', 'Renovasyon ve güçlendirme': 'Renovation and retrofit' }
const projectType = (value: string, locale: Locale) => locale === 'EN' ? projectTypeEnglish[value] || value : value

const healthClass = (health: ProjectHealth) => ({ Normal: 'healthy', Dikkat: 'watch', Kritik: 'critical', Askıda: 'paused' })[health]
const healthLabel = (health: ProjectHealth, locale: Locale) => locale === 'TR' ? health : ({ Normal: 'On Track', Dikkat: 'Watch', Kritik: 'Critical', Askıda: 'Paused' })[health]
const phaseLabel = (phase: ProjectPhase, locale: Locale) => locale === 'TR' ? phase : ({ Planlama: 'Planning', Tedarik: 'Procurement', Mobilizasyon: 'Mobilization', Uygulama: 'Execution', Kapanış: 'Close-out', Tamamlandı: 'Completed' })[phase]
const formatCurrency = (value: number, currency: Currency, locale: Locale, compact = false) => new Intl.NumberFormat(locale === 'TR' ? 'tr-TR' : 'en-US', {
  style: 'currency', currency, notation: compact ? 'compact' : 'standard', maximumFractionDigits: compact ? 1 : 0
}).format(value)
const formatDate = (value: string | undefined, locale: Locale) => value ? new Intl.DateTimeFormat(locale === 'TR' ? 'tr-TR' : 'en-GB').format(new Date(`${value}T00:00:00`)) : '—'

function HealthTag({ health, locale }: { health: ProjectHealth; locale: Locale }) {
  const icon = { Normal: <CheckCircleFilled />, Dikkat: <ExclamationCircleFilled />, Kritik: <WarningFilled />, Askıda: <PauseCircleFilled /> }[health]
  return <Tag icon={icon} className={`kps-health-tag ${healthClass(health)}`}>{healthLabel(health, locale)}</Tag>
}

function TurkeyMap({ projects, activeId, onSelect, locale }: { projects: Project[]; activeId: string; onSelect: (project: Project) => void; locale: Locale }) {
  const activeProject = projects.find(project => project.id === activeId) || projects[0]
  const alertCount = projects.reduce((sum, project) => sum + (project.health === 'Kritik' ? 1 : 0), 0)
  return (
    <section className="kps-map-panel" aria-label={text[locale].mapTitle}>
      <div className="kps-panel-heading">
        <div><span>PORTFOLIO / LIVE MAP</span><h2>{text[locale].mapTitle}</h2></div>
        <p>{text[locale].mapHint}</p>
      </div>
      <div className="kps-map-stage">
        <div className="kps-map-canvas">
          <div className="kps-real-map" role="img" data-caption={text[locale].mapRegions} aria-label={locale === 'TR' ? 'İl sınırlarıyla Türkiye haritası' : 'Map of Türkiye with provincial boundaries'}><img src="/assets/maps/turkey-provinces.svg" alt="" /></div>
          {activeProject && <div key={`zone-${activeProject.id}`} className={`kps-map-active-zone ${healthClass(activeProject.health)}`} style={{ left:`${projectMapPosition(activeProject).left}%`, top:`${projectMapPosition(activeProject).top}%` }} />}
          {projects.map((project,index) => (
            <Tooltip key={project.id} title={`${project.name} · ${healthLabel(project.health, locale)}`}>
              <button
                type="button"
                className={`kps-map-pin ${healthClass(project.health)} ${activeId === project.id ? 'active' : ''}`}
                style={{ left: `${projectMapPosition(project).left}%`, top: `${projectMapPosition(project).top}%`, '--pin-order':index } as React.CSSProperties}
                onMouseEnter={() => onSelect(project)}
                onFocus={() => onSelect(project)}
                onClick={() => onSelect(project)}
                aria-label={`${project.name}, ${project.city}`}
              >
                <span><EnvironmentFilled /></span><i></i>
              </button>
            </Tooltip>
          ))}
          {activeProject && <div key={`callout-${activeProject.id}`} className="kps-map-callout" style={{ left:`${Math.min(76,Math.max(15,projectMapPosition(activeProject).left))}%`, top:`${Math.min(72,Math.max(18,projectMapPosition(activeProject).top))}%` }}><span>{activeProject.code} · {activeProject.city}</span><b>{activeProject.name}</b><div><small>{text[locale].progress} <strong>{activeProject.physicalProgress}%</strong></small><small>{locale === 'TR' ? 'Açık risk' : 'Open risks'} <strong>{activeProject.openRisks}</strong></small></div></div>}
        </div>
        <div className={`kps-map-notice ${alertCount ? 'attention' : ''}`}><BellOutlined /><span><b>{alertCount ? (locale === 'TR' ? `${alertCount} proje müdahale bekliyor` : `${alertCount} ${alertCount === 1 ? 'project requires' : 'projects require'} attention`) : (locale === 'TR' ? 'Portföy normal akışta' : 'Portfolio is on track')}</b><small>{locale === 'TR' ? 'Harita durumu proje sağlık kayıtlarından güncellenir.' : 'Map status reflects project health records.'}</small></span></div>
        <div className="kps-map-legend">
          {(['Normal', 'Dikkat', 'Kritik', 'Askıda'] as ProjectHealth[]).map(item => <span key={item}><i className={healthClass(item)}></i>{healthLabel(item, locale)}</span>)}
        </div>
        <small className="kps-map-credit">WIKIMEDIA COMMONS · CC BY-SA 3.0</small>
      </div>
    </section>
  )
}

function ProjectSummaryCard({ project, selected, locale, index, onSelect, onOpen }: { project: Project; selected: boolean; locale: Locale; index: number; onSelect: () => void; onOpen: () => void }) {
  const c = text[locale]
  return (
    <article className={`kps-project-summary ${selected ? 'selected' : ''}`} style={{'--card-order':index} as React.CSSProperties} onMouseEnter={onSelect} onFocus={onSelect} onClick={onOpen} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen() } }} tabIndex={0} role="button">
      <div className="kps-project-summary-top"><span>{project.code}</span><HealthTag health={project.health} locale={locale} /></div>
      <h3>{project.name}</h3>
      <p><EnvironmentFilled /> {project.district}, {project.city}</p>
      <div className="kps-project-phase"><span>{phaseLabel(project.phase, locale)}</span><b>{project.physicalProgress}%</b></div>
      <Progress percent={project.physicalProgress} showInfo={false} strokeColor={project.health === 'Kritik' ? '#a94e45' : '#2b6f69'} trailColor="#dce1dd" size="small" />
      <div className="kps-project-summary-flow"><span>{c.openRequests}<b>{project.openRequests}</b></span><span>{c.openOrders}<b>{project.openOrders}</b></span><span>{c.discovery}<b>{project.discoveries}</b></span></div>
      <div className="kps-project-summary-foot"><span>{c.budget}<b>{formatCurrency(project.budget, project.currency, locale, true)}</b></span><span>{c.openRisks}<b className={project.openRisks > 3 ? 'danger' : ''}>{project.openRisks}</b></span></div>
    </article>
  )
}

function DetailOverview({ project, locale }: { project: Project; locale: Locale }) {
  const c = text[locale]
  return <div className="kps-detail-overview">
    <section className="kps-detail-narrative"><span>PROJECT BRIEF</span><h3>{project.description}</h3><div><b>{projectType(project.type, locale)}</b><i>{project.contractor}</i></div></section>
    <section className="kps-detail-metrics">
      <article><span>{c.budget}</span><b>{formatCurrency(project.budget, project.currency, locale, true)}</b><small>{project.currency} · {c.approvedBase}</small></article>
      <article><span>{c.physical}</span><b>{project.physicalProgress}%</b><Progress percent={project.physicalProgress} showInfo={false} strokeColor="#2b6f69" /></article>
      <article><span>{c.cost}</span><b>{project.costProgress}%</b><Progress percent={project.costProgress} showInfo={false} strokeColor="#b2843f" /></article>
    </section>
    <section className="kps-detail-grid">
      <div><span>{c.plannedStart}</span><b>{formatDate(project.plannedStart, locale)}</b></div><div><span>{c.plannedEnd}</span><b>{formatDate(project.plannedEnd, locale)}</b></div>
      <div><span>{c.actualStart}</span><b>{formatDate(project.actualStart, locale)}</b></div><div><span>{c.manager.toLocaleUpperCase(locale === 'TR' ? 'tr-TR' : 'en-US')}</span><b>{project.manager}</b></div>
      <div><span>{c.mainContractor}</span><b>{project.contractor}</b></div><div><span>{c.subPackage}</span><b>{project.subcontractors.length} {c.activeFirms}</b></div>
    </section>
  </div>
}

function ProjectDetailModal({ project, locale, open, onClose, onEdit }: { project: Project | null; locale: Locale; open: boolean; onClose: () => void; onEdit: (project: Project) => void }) {
  if (!project) return null
  const c = text[locale]
  const documentColumns: TableColumnsType<Project['documents'][number]> = [
    { title: c.docName, dataIndex: 'name', key: 'name', render: value => <b>{value}</b> },
    { title: c.docCategory, dataIndex: 'category', key: 'category' },
    { title: c.docRevision, dataIndex: 'revision', key: 'revision', width: 120, render: value => <Tag>{value}</Tag> },
    { title: c.docUpdated, dataIndex: 'updatedAt', key: 'updatedAt', width: 140, align: 'right' }
  ]
  return <Modal open={open} onCancel={onClose} footer={null} width={1160} centered className="kps-project-modal" destroyOnHidden>
    <header className={`kps-detail-header ${healthClass(project.health)}`}>
      <div><span>{project.code} / {project.city.toLocaleUpperCase('tr-TR')}</span><h2>{project.name}</h2><p>{projectType(project.type, locale)} · {project.district}, {project.city}</p></div>
      <div className="kps-detail-header-actions"><HealthTag health={project.health} locale={locale} /><Button icon={<EditOutlined />} onClick={() => onEdit(project)}>{c.edit}</Button></div>
    </header>
    <Tabs className="kps-detail-tabs" items={[
      { key: 'overview', label: c.overview, children: <DetailOverview project={project} locale={locale} /> },
      { key: 'operations', label: c.operations, children: <div className="kps-operation-grid">
        <article><FileSearchOutlined /><span>{c.discovery}</span><b>{project.discoveries}</b><small>{c.revisedEstimate}</small></article>
        <article><AuditOutlined /><span>{c.openRequests}</span><b>{project.openRequests}</b><small>{c.awaitingQuote}</small></article>
        <article><ShoppingCartOutlined /><span>{c.openOrders}</span><b>{project.openOrders}</b><small>{c.inDelivery}</small></article>
        <article className={project.openRisks > 3 ? 'risk' : ''}><SafetyCertificateOutlined /><span>{c.openRisks}</span><b>{project.openRisks}</b><small>{c.openInLog}</small></article>
      </div> },
      { key: 'team', label: c.team, children: <div className="kps-team-list">{project.team.map(member => <article key={member.id}><Avatar>{member.initials}</Avatar><div><b>{member.name}</b><span>{userTitle(member.title, locale)}</span></div><Tag>{userRole(member.role, locale)}</Tag></article>)}</div> },
      { key: 'documents', label: c.documents, children: <Table rowKey="id" columns={documentColumns} dataSource={project.documents} pagination={false} scroll={{ x: 640 }} locale={{ emptyText: <Empty description={c.noData} /> }} /> }
    ]} />
  </Modal>
}

function ProjectDrawer({ open, project, locale, onClose, onSave }: { open: boolean; project: Project | null; locale: Locale; onClose: () => void; onSave: (values: ProjectFormValues) => void }) {
  const [form] = Form.useForm<ProjectFormValues>()
  const c = text[locale]
  useEffect(() => {
    if (!open) return
    if (!project) { form.resetFields(); form.setFieldsValue({ currency: 'TRY', phase: 'Planlama', health: 'Normal', physicalProgress: 0, costProgress: 0 } as ProjectFormValues); return }
    form.setFieldsValue({
      ...project,
      plannedDates: [dayjs(project.plannedStart), dayjs(project.plannedEnd)],
      actualDates: project.actualStart && project.actualEnd ? [dayjs(project.actualStart), dayjs(project.actualEnd)] : undefined
    })
  }, [form, open, project])
  const f = formText[locale]
  return <Drawer open={open} onClose={onClose} width={720} className="kps-project-drawer" title={<div><span>PROJECT MASTER DATA</span><b>{project ? project.name : c.addProject}</b></div>} extra={<Space><Button onClick={onClose}>{c.cancel}</Button><Button type="primary" onClick={() => form.submit()}>{c.save}</Button></Space>} destroyOnClose>
    <Form form={form} layout="vertical" requiredMark="optional" onFinish={onSave}>
      <div className="kps-form-section"><span>{f.identity}</span><p>{f.identityHint}</p></div>
      <div className="kps-form-grid"><Form.Item name="code" label={f.code} rules={[{ required: true }]}><Input placeholder="KPS-2604" /></Form.Item><Form.Item name="name" label={f.name} rules={[{ required: true }]}><Input placeholder={f.namePlaceholder} /></Form.Item></div>
      <Form.Item name="type" label={f.type} rules={[{ required: true }]}><Select placeholder={f.typePlaceholder} options={projectTypeOptions.map(value => ({ value, label: projectType(value, locale) }))} /></Form.Item>
      <div className="kps-form-grid"><Form.Item name="city" label={f.city} rules={[{ required: true }]}><Select showSearch placeholder={f.cityPlaceholder} options={['İstanbul','Ankara','İzmir','Kocaeli','Bursa','Antalya','Adana','Gaziantep'].map(value => ({ value, label: value }))} /></Form.Item><Form.Item name="district" label={f.district} rules={[{ required: true }]}><Input placeholder={f.districtPlaceholder} /></Form.Item></div>
      <div className="kps-form-section"><span>{f.schedule}</span><p>{f.scheduleHint}</p></div>
      <Form.Item name="plannedDates" label={f.plannedDates} rules={[{ required: true }]}><RangePicker format="DD.MM.YYYY" /></Form.Item>
      <Form.Item name="actualDates" label={f.actualDates}><RangePicker format="DD.MM.YYYY" /></Form.Item>
      <div className="kps-form-grid"><Form.Item name="budget" label={f.budget} rules={[{ required: true }]}><InputNumber min={0} controls={false} placeholder={f.budgetPlaceholder} formatter={value => value ? Number(value).toLocaleString('tr-TR') : ''} parser={value => Number(String(value || '').replace(/\./g, '')) as 0} /></Form.Item><Form.Item name="currency" label={f.currency}><Select options={['TRY','USD','EUR'].map(value => ({ value, label: value }))} /></Form.Item></div>
      <div className="kps-form-section"><span>{f.status}</span><p>{f.statusHint}</p></div>
      <div className="kps-form-grid"><Form.Item name="phase" label={f.phase}><Select placeholder={f.phasePlaceholder} options={phaseOptions.map(value => ({ value, label: phaseLabel(value as ProjectPhase, locale) }))} /></Form.Item><Form.Item name="health" label={f.health}><Select placeholder={f.healthPlaceholder} options={healthOptions.map(value => ({ value, label: healthLabel(value as ProjectHealth, locale) }))} /></Form.Item></div>
      <div className="kps-form-grid"><Form.Item name="physicalProgress" label={f.physical}><InputNumber min={0} max={100} /></Form.Item><Form.Item name="costProgress" label={f.cost}><InputNumber min={0} max={100} /></Form.Item></div>
      <div className="kps-form-grid"><Form.Item name="manager" label={f.manager} rules={[{ required: true }]}><Select placeholder={f.managerPlaceholder} options={sampleUsers.map(user => ({ value: user.name, label: `${user.name} · ${userTitle(user.title, locale)}` }))} /></Form.Item><Form.Item name="contractor" label={f.contractor}><Input placeholder={f.contractorPlaceholder} /></Form.Item></div>
      <Form.Item name="description" label={f.description}><Input.TextArea rows={4} maxLength={600} showCount /></Form.Item>
    </Form>
  </Drawer>
}

function PortfolioView({ projects, locale, onOpen, onAdd }: { projects: Project[]; locale: Locale; onOpen: (project: Project) => void; onAdd: () => void }) {
  const [activeId, setActiveId] = useState(projects[0]?.id || '')
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const critical = projects.filter(project => project.health === 'Kritik').length
  const decisions = projects.reduce((sum, project) => sum + project.openRequests + project.openRisks, 0)
  const c = text[locale]
  return <>
    <div className="kps-page-heading"><div><span>PORTFOLIO CONTROL / {scenarioDay()}</span><h1>{c.pageTitle}</h1><p>{c.pageDescription}</p></div><Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>{c.addProject}</Button></div>
    <section className="kps-command-strip">
      <div><span>{c.activePortfolio}</span><b>{projects.length} <small>{c.projectUnit}</small></b></div>
      <div><span>{c.budget}</span><b>{formatCurrency(totalBudget, 'TRY', locale, true)}</b></div>
      <div><span>{c.criticalProjects}</span><b className={critical ? 'danger' : ''}>{critical}</b></div>
      <div><span>{c.currentDecision}</span><b>{decisions}</b></div>
    </section>
    <div className="kps-portfolio-grid">
      <TurkeyMap projects={projects} activeId={activeId} onSelect={project => setActiveId(project.id)} locale={locale} />
      <aside className="kps-project-rail"><div className="kps-rail-heading"><span>{c.allProjects}</span><b>{projects.length}</b></div>{projects.map((project,index) => <ProjectSummaryCard key={project.id} project={project} index={index} selected={activeId === project.id} locale={locale} onSelect={() => setActiveId(project.id)} onOpen={() => onOpen(project)} />)}</aside>
    </div>
  </>
}

function ProjectsView({ projects, locale, onOpen, onEdit, onDelete, onAdd }: { projects: Project[]; locale: Locale; onOpen: (project: Project) => void; onEdit: (project: Project) => void; onDelete: (project: Project) => void; onAdd: () => void }) {
  const c = text[locale]
  const [query, setQuery] = useState('')
  const [healthFilter, setHealthFilter] = useState<ProjectHealth | 'all'>('all')
  const normalizedQuery = query.trim().toLocaleLowerCase(locale === 'TR' ? 'tr-TR' : 'en-US')
  const filteredProjects = projects.filter(project => {
    const matchesQuery = !normalizedQuery || [project.code, project.name, project.city, project.district, project.manager]
      .some(value => value.toLocaleLowerCase(locale === 'TR' ? 'tr-TR' : 'en-US').includes(normalizedQuery))
    return matchesQuery && (healthFilter === 'all' || project.health === healthFilter)
  })
  const columns: TableColumnsType<Project> = [
    { title: locale === 'TR' ? 'PROJE' : 'PROJECT', key: 'project', width: 300, render: (_, project) => <button className="kps-table-project" onClick={() => onOpen(project)}><b>{project.name}</b><span>{project.code} · {projectType(project.type, locale)}</span></button> },
    { title: locale === 'TR' ? 'KONUM' : 'LOCATION', key: 'location', width: 150, render: (_, project) => <span>{project.district}<small className="kps-cell-sub">{project.city}</small></span> },
    { title: c.phase.toUpperCase(), dataIndex: 'phase', key: 'phase', width: 140, render: value => phaseLabel(value, locale) },
    { title: c.health.toUpperCase(), dataIndex: 'health', key: 'health', width: 130, render: value => <HealthTag health={value} locale={locale} /> },
    { title: c.physical.toUpperCase(), key: 'progress', width: 180, render: (_, project) => <div className="kps-table-progress"><Progress percent={project.physicalProgress} showInfo={false} strokeColor="#2b6f69" /><b>{project.physicalProgress}%</b></div> },
    { title: c.budget.toUpperCase(), key: 'budget', width: 150, align: 'right', render: (_, project) => <b>{formatCurrency(project.budget, project.currency, locale, true)}</b> },
    { title: '', key: 'actions', width: 56, fixed: 'right', render: (_, project) => <Dropdown trigger={['click']} menu={{ items: [
      { key: 'open', label: c.projectDetails, icon: <FolderOpenOutlined />, onClick: () => onOpen(project) },
      { key: 'edit', label: c.edit, icon: <EditOutlined />, onClick: () => onEdit(project) },
      { type: 'divider' },
      { key: 'delete', danger: true, label: c.delete, icon: <DeleteOutlined />, onClick: () => onDelete(project) }
    ] }}><Button type="text" icon={<MoreOutlined />} aria-label={c.actions} /></Dropdown> }
  ]
  return <div className="kps-module-page"><div className="kps-page-heading compact"><div><span>PROJECT REGISTER / MASTER DATA</span><h1>{c.projects}</h1><p>{c.projectsDescription}</p></div><Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>{c.addProject}</Button></div>
    <section className="kps-table-shell"><div className="kps-table-toolbar"><Input prefix={<SearchOutlined />} value={query} onChange={event => setQuery(event.target.value)} placeholder={c.searchPlaceholder} allowClear /><Select value={healthFilter} onChange={setHealthFilter} options={[{ value:'all',label:c.allHealth },...healthOptions.map(value=>({value,label:<span className={`kps-option-dot ${healthClass(value as ProjectHealth)}`}>{healthLabel(value as ProjectHealth, locale)}</span>}))]} /><span className="kps-filter-result">{filteredProjects.length} / {projects.length} {c.projectUnit}</span></div><Table rowKey="id" columns={columns} dataSource={filteredProjects} pagination={false} scroll={{ x: 1120 }} locale={{ emptyText: <Empty description={c.noData} /> }} /></section>
    <div className="kps-mobile-project-list">{filteredProjects.map((project,index) => <ProjectSummaryCard key={project.id} project={project} selected={false} locale={locale} index={index} onSelect={() => {}} onOpen={() => onOpen(project)} />)}{!filteredProjects.length && <Empty description={c.noData} />}</div>
  </div>
}

function ManagementView({ locale }: { locale: Locale }) {
  const c = text[locale]
  return <div className="kps-module-page"><div className="kps-page-heading compact"><div><span>PROJECT OPERATIONS / MANAGEMENT</span><h1>{c.managementTitle}</h1><p>{c.managementDescription}</p></div><Button icon={<PlusOutlined />}>{c.newRecord}</Button></div>
    <section className="kps-user-grid">{sampleUsers.map((user, index) => <article key={user.id} style={{ '--card-order': index } as React.CSSProperties}><Avatar>{user.initials}</Avatar><div><span>{userTitle(user.title, locale)}</span><h3>{user.name}</h3><p>{userRole(user.role, locale)}</p></div><Button icon={<TeamOutlined />}>{c.managePermissions}</Button></article>)}</section>
  </div>
}

export function KapsamApp({ initialPath = 'portfolio' }: { initialPath?: string }) {
  const initialRootPath = initialPath.split('/')[0]
  const initialView = (['portfolio','projects','discoveries','procurement','field','reports','management'].includes(initialRootPath) ? initialRootPath : 'portfolio') as ViewKey
  const [locale, setLocale] = usePref<Locale>('kapsam.locale', 'TR')
  const [view, setView] = useState<ViewKey>(initialView)
  const [projects, setProjects] = useState<Project[]>(readProjects)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const c = text[locale]

  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(projects)) }, [projects])
  const menuItems = useMemo<MenuProps['items']>(() => [
    { key: 'portfolio', icon: <AppstoreOutlined />, label: c.portfolio },
    { key: 'projects', icon: <ProjectOutlined />, label: c.projects },
    { type: 'group', label: locale === 'TR' ? 'OPERASYON' : 'OPERATIONS', children: [
      { key: 'discoveries', icon: <FileSearchOutlined />, label: c.discoveries },
      { key: 'procurement', icon: <ShoppingCartOutlined />, label: c.procurement },
      { key: 'field', icon: <BuildOutlined />, label: c.field }
    ] },
    { type: 'group', label: locale === 'TR' ? 'KONTROL' : 'CONTROL', children: [
      { key: 'reports', icon: <BarChartOutlined />, label: c.reports },
      { key: 'management', icon: <SettingOutlined />, label: c.management }
    ] }
  ], [c, locale])

  const changeView = (next: ViewKey) => { setView(next); history.replaceState({}, '', `#/demo/atlas/${next}`) }
  const openProject = (project: Project) => { setSelectedProject(project); setDetailOpen(true) }
  const editProject = (project: Project) => { setEditingProject(project); setDetailOpen(false); setDrawerOpen(true) }
  const addProject = () => { setEditingProject(null); setDrawerOpen(true) }
  const deleteProject = (project: Project) => Modal.confirm({ title: locale === 'TR' ? `${project.name} silinsin mi?` : `Delete ${project.name}?`, content: c.deleteBody, okText: c.deleteOk, okButtonProps: { danger: true }, cancelText: c.cancel, onOk: () => setProjects(current => current.filter(item => item.id !== project.id)) })
  const saveProject = (values: ProjectFormValues) => {
    const planned = values.plannedDates as [Dayjs, Dayjs]
    const actual = values.actualDates as [Dayjs, Dayjs] | undefined
    if (editingProject) {
      setProjects(current => current.map(project => project.id === editingProject.id ? { ...project, ...values, plannedStart: planned[0].format('YYYY-MM-DD'), plannedEnd: planned[1].format('YYYY-MM-DD'), actualStart: actual?.[0]?.format('YYYY-MM-DD'), actualEnd: actual?.[1]?.format('YYYY-MM-DD') } as Project : project))
    } else {
      const cityCoordinates: Record<string, {x:number;y:number}> = { İstanbul:{x:190,y:98}, Ankara:{x:329,y:150}, İzmir:{x:142,y:165}, Kocaeli:{x:206,y:104}, Bursa:{x:188,y:139}, Antalya:{x:250,y:202}, Adana:{x:357,y:190}, Gaziantep:{x:416,y:180} }
      const created: Project = { id: `prj-${Date.now()}`, ...values, plannedStart: planned[0].format('YYYY-MM-DD'), plannedEnd: planned[1].format('YYYY-MM-DD'), actualStart: actual?.[0]?.format('YYYY-MM-DD'), actualEnd: actual?.[1]?.format('YYYY-MM-DD'), coordinates: cityCoordinates[values.city] || {x:260,y:140}, subcontractors: [], openRequests: 0, openOrders: 0, openRisks: 0, discoveries: 0, team: sampleUsers.slice(0,1), documents: [] }
      setProjects(current => [created, ...current])
    }
    setDrawerOpen(false)
  }

  const content = view === 'portfolio'
    ? <PortfolioView projects={projects} locale={locale} onOpen={openProject} onAdd={addProject} />
    : view === 'projects'
      ? <ProjectsView projects={projects} locale={locale} onOpen={openProject} onEdit={editProject} onDelete={deleteProject} onAdd={addProject} />
      : view === 'discoveries'
        ? <DiscoveryWorkspace projects={projects} locale={locale} />
        : view === 'procurement'
          ? <ProcurementWorkspace projects={projects} locale={locale} initialTab={location.hash.split('/')[4] as 'requests' | 'comparison' | 'orders' | undefined} />
          : view === 'field'
            ? <FieldProgressWorkspace projects={projects} locale={locale} />
            : view === 'reports'
              ? <ReportsWorkspace projects={projects} locale={locale} />
              : <ManagementView locale={locale} />

  return <ConfigProvider locale={locale === 'TR' ? trTR : enUS} theme={{ token: { colorPrimary:'#315f68', colorInfo:'#315f68', colorSuccess:'#2b6f69', colorWarning:'#b2843f', colorError:'#a94e45', colorText:'#17252d', colorTextSecondary:'#607078', colorBorder:'#cfd6d1', colorBgContainer:'#fbfcfa', controlItemBgHover:'#eef4f4', controlItemBgActive:'#dceaec', controlItemBgActiveHover:'#cfe2e5', borderRadius:6, fontFamily:'Inter, Segoe UI, Arial, sans-serif', fontSize:14, controlHeight:40 }, components: { Button:{fontWeight:650}, Table:{headerBg:'#eef1ee',headerColor:'#59686f',rowHoverBg:'#f2f5f2'}, Select:{optionSelectedBg:'#dceaec',optionActiveBg:'#eef4f4',optionSelectedColor:'#17252d',optionSelectedFontWeight:650}, Menu:{itemBg:'transparent',itemColor:'#3d4f56',itemHoverBg:'#e9eeec',itemHoverColor:'#17252d',itemSelectedBg:'#e8e1d2',itemSelectedColor:'#17252d',groupTitleColor:'#64757c'}, Modal:{contentBg:'#f5f6f3'}, Drawer:{colorBgElevated:'#f6f7f4'}, Tooltip:{colorBgSpotlight:'#ffffff',colorTextLightSolid:'#17252d',boxShadowSecondary:'0 8px 24px rgba(23,37,45,.16), 0 0 0 1px #cfd6d1'} } }}>
    <App><Layout className="kps-root">
      <Header className="kps-topbar"><div className="kps-brand"><span>K</span><div><b>Kapsam</b><small>PROJECT CONTROL</small></div></div><div className="kps-top-context"><span><i></i> {c.demoArea}</span><Segmented options={['TR','EN']} value={locale} onChange={value => setLocale(value as Locale)} /><Tooltip title={c.notifications}><Badge count={5} size="small"><Button type="text" icon={<BellOutlined />} aria-label={c.notifications} /></Badge></Tooltip><Avatar>DK</Avatar></div></Header>
      <Layout className="kps-layout"><Sider width={248} className="kps-sider"><div className="kps-nav-head"><span>{locale === 'TR' ? 'ÇALIŞMA ALANI' : 'WORKSPACE'}</span><b>{locale === 'TR' ? 'Proje operasyonları' : 'Project operations'}</b><small>KPS / 2026</small></div><Menu mode="inline" selectedKeys={[view]} items={menuItems} onClick={({key}) => changeView(key as ViewKey)} /><div className="kps-sider-foot"><span><BankOutlined /></span><div><b>{projects.length} {locale === 'TR' ? 'aktif proje' : 'active projects'}</b><small>{locale === 'TR' ? 'Portföy kontrol alanı' : 'Portfolio control scope'}</small></div></div></Sider><Content className="kps-content">{content}</Content></Layout>
      <nav className="kps-mobile-nav" aria-label={locale === 'TR' ? 'Modüller' : 'Modules'}>{(['portfolio','projects','discoveries','procurement','field','reports','management'] as ViewKey[]).map(item => <button key={item} type="button" className={view===item?'active':''} aria-current={view===item?'page':undefined} onClick={()=>changeView(item)}>{item==='portfolio'?<AppstoreOutlined/>:item==='projects'?<ProjectOutlined/>:item==='discoveries'?<FileSearchOutlined/>:item==='procurement'?<ShoppingCartOutlined/>:item==='field'?<BuildOutlined/>:item==='reports'?<BarChartOutlined/>:<SettingOutlined/>}<span>{text[locale][item]}</span></button>)}</nav>
      <ProjectDetailModal project={selectedProject} locale={locale} open={detailOpen} onClose={() => setDetailOpen(false)} onEdit={editProject} />
      <ProjectDrawer open={drawerOpen} project={editingProject} locale={locale} onClose={() => setDrawerOpen(false)} onSave={saveProject} />
    </Layout></App>
  </ConfigProvider>
}
