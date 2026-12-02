import React, { useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { stagger, useCountUp } from '../demo-kit/motion'
import { Empty, NumberField, Select, TextField, relativeTime } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { loadRafState, resetRafState, saveRafState } from './store'
import {
  abcMap, annualValue, causeBreakdown, causeLabels, countAccuracy, countIntervalDays, daysBetween,
  differenceOf, isCounted, needsRecount, openVarianceValue, overdueTasks, pendingExplains, pendingFor,
  planCompliance, shrinkSeries, shrinkageValue, skuOf, taskOf, todayISO, toleranceQty, tolerancePercent,
  varianceQueue
} from './metrics'
import type { AbcClass, Locale, RafState, VarianceCause } from './types'

/* --------------------------------------------------------------- metinler */

const copy = {
  TR: {
    brand: 'RAF', tagline: 'DEPO SAYIM VE FARK YÖNETİMİ', workspace: 'Demo çalışma alanı', reset: 'Demoyu sıfırla',
    nav: { overview: 'Kontrol merkezi', plan: 'Sayım planı', variances: 'Farklar', history: 'Hareket geçmişi' },
    accuracy: 'Sayım doğruluğu', compliance: 'Plan uyumu', openVariance: 'Açık fark değeri', shrink: 'Kayıp değeri', overdue: 'Gecikmiş sayım',
    sku: 'Ürün', location: 'Lokasyon', abc: 'Sınıf', due: 'Termin', system: 'Sistem', counted: 'Sayılan',
    diff: 'Fark', value: 'Değer', status: 'Durum', action: 'Aksiyon', tolerance: 'Tolerans',
    count: 'Sayım gir', recount: 'Yeniden say', resolve: 'Sonuçlandır', open: 'Aç', back: 'Listeye dön',
    planTitle: 'Bu hafta ne sayılacak?', planLead: 'Sınıf elle atanmaz: ürünler yıllık kullanım değerine göre sıralanır, kümülatif değerin ilk %70’i A olur. Sayım sıklığı ve tolerans sınıftan gelir.',
    varTitle: 'Hangi fark gerçekten kayıp?', varLead: 'Fark otomatik olarak hata değildir. Sayım yanlış olabilir, işlenmemiş hareket olabilir, ürün başka rafta olabilir. Nedeni kaydedilmeyen fark tekrar eder.',
    needRecount: 'Yeniden sayım gerekli', explained: 'Bekleyen hareket açıklıyor olabilir',
    cause: 'Fark nedeni', note: 'Açıklama', save: 'Kaydet', cancel: 'Vazgeç',
    adjusts: 'Stok düzeltilir', noAdjust: 'Stok düzeltilmez',
    pendingTitle: 'İşlenmemiş hareketler', ledger: 'Hareket geçmişi', noRecords: 'Kayıt yok', method: 'Yöntem',
    countTitle: 'Sayım kaydet', countedQty: 'Sayılan miktar', recountTitle: 'Yeniden sayım',
    causeDist: 'Farklar neden çıkıyor?', within: 'tolerans içinde', days: 'gün', units: 'adet'
  },
  EN: {
    brand: 'RAF', tagline: 'WAREHOUSE COUNTING & VARIANCE', workspace: 'Demo workspace', reset: 'Reset demo',
    nav: { overview: 'Control centre', plan: 'Count plan', variances: 'Variances', history: 'Activity' },
    accuracy: 'Count accuracy', compliance: 'Plan compliance', openVariance: 'Open variance value', shrink: 'Shrinkage value', overdue: 'Overdue counts',
    sku: 'Item', location: 'Location', abc: 'Class', due: 'Due', system: 'System', counted: 'Counted',
    diff: 'Variance', value: 'Value', status: 'Status', action: 'Action', tolerance: 'Tolerance',
    count: 'Enter count', recount: 'Recount', resolve: 'Resolve', open: 'Open', back: 'Back to list',
    planTitle: 'What gets counted this week?', planLead: 'Class is not assigned by hand: items are ranked by annual usage value and the first 70% of cumulative value becomes A. Frequency and tolerance follow the class.',
    varTitle: 'Which variance is a real loss?', varLead: 'A variance is not automatically an error. The count may be wrong, a movement may be unposted, the item may sit in another bin. A variance closed without a cause comes back.',
    needRecount: 'Recount required', explained: 'A pending movement may explain this',
    cause: 'Cause', note: 'Note', save: 'Save', cancel: 'Cancel',
    adjusts: 'Stock is adjusted', noAdjust: 'Stock is not adjusted',
    pendingTitle: 'Unposted movements', ledger: 'Activity', noRecords: 'No records', method: 'Method',
    countTitle: 'Record count', countedQty: 'Counted quantity', recountTitle: 'Recount',
    causeDist: 'Where do variances come from?', within: 'within tolerance', days: 'days', units: 'units'
  }
} as const

/* ------------------------------------------------------------------ ikonlar */

const icons = {
  overview: <path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />,
  plan: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4M8 14h3" /></>,
  variances: <><path d="M12 3 2.7 20h18.6z" /><path d="M12 9v5M12 18h.01" /></>,
  history: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6l4 2" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  box: <><path d="m3 7 9-4 9 4v10l-9 4-9-4z" /><path d="M3 7l9 4 9-4M12 11v10" /></>,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>
} as const

const Icon = ({ name, size = 18 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

const NAV = ['overview', 'plan', 'variances', 'history'] as const
type View = (typeof NAV)[number]

/* Tohum verideki serbest metinler Türkçe yazıldı; İngilizce arayüzde aynı
   kayıtlar bu sözlükten okunur. Sözlükte olmayan metin olduğu gibi kalır. */
const seedEN: Record<string, string> = {
  'Paslanmaz çelik rulman yatağı': 'Stainless steel bearing housing',
  'Hidrolik hortum 3/4"': 'Hydraulic hose 3/4"',
  'Servo motor sürücü kartı': 'Servo motor drive board',
  'Kontaktör 40A': 'Contactor 40A',
  'Endüstriyel yağ EP2 18 kg': 'Industrial grease EP2 18 kg',
  'Filtre kartuşu 10 mikron': 'Filter cartridge 10 micron',
  'Oluklu mukavva koli 60×40': 'Corrugated box 60×40',
  'Streç film 500 mm': 'Stretch film 500 mm',
  'Alüminyum profil 40×40': 'Aluminium profile 40×40',
  'Enkoder kablosu 5 m': 'Encoder cable 5 m',
  'Eldiven nitril (100 lü)': 'Nitrile gloves (box of 100)',
  'Zincir dişli Z25': 'Chain sprocket Z25',
  adet: 'pcs', metre: 'm', kova: 'pails', rulo: 'rolls', kutu: 'boxes',
  'Mal kabul yapıldı, depo girişi henüz işlenmedi.': 'Goods received; warehouse entry not yet posted.',
  'Sevk irsaliyesi kesildi, stok düşümü bekliyor.': 'Delivery note issued; stock deduction pending.',
  'Yeniden sayım tamamlandı': 'Recount completed',
  'HM-4021 · ikinci sayım 146 adet, ilk sayımla aynı.': 'HM-4021 · second count 146 pcs, same as the first.',
  'Fark kayıp olarak kapatıldı': 'Variance closed as shrinkage',
  '2 adet · ₺3.680 stoktan düşüldü.': '2 pcs · ₺3,680 deducted from stock.',
  'Sayım kaydedildi': 'Count recorded',
  'AM-9102 · 4.742 adet sayıldı, sistemde 4.800.': 'AM-9102 · 4,742 pcs counted, system holds 4,800.',
  'EL-2210 · 19 adet sayıldı, sistemde 22.': 'EL-2210 · 19 pcs counted, system holds 22.',
  'SR-7710 · 33 kova sayıldı, sistemde 36.': 'SR-7710 · 33 pails counted, system holds 36.'
}

/** Neden hangi işleme yol açar? Kuralın kendisi ekranda görünür olmalı. */
const causeAdjusts: Record<VarianceCause, boolean> = {
  recount: false,
  pending: false,   // hareket işlenince fark kapanır, stoğa dokunulmaz
  location: false,  // ürün duruyor, yeri yanlış — miktar düzeltilmez
  shrinkage: true,
  systemError: true
}

export function RafApp({ initialPath = 'overview' }: { initialPath?: string }) {
  const [path, setPath] = useState(initialPath || 'overview')
  const [locale, setLocale] = usePref<Locale>('raf.locale', 'TR')
  const [state, setState] = useState<RafState>(() => loadRafState())
  const [notice, setNotice] = useState<{ text: string; undo?: RafState } | null>(null)
  const [countFor, setCountFor] = useState<string | null>(null)
  const [countQty, setCountQty] = useState(0)
  const [resolveFor, setResolveFor] = useState<string | null>(null)
  const [cause, setCause] = useState<VarianceCause>('shrinkage')
  const [causeNote, setCauseNote] = useState('')

  const c = copy[locale]
  const tag = locale === 'TR' ? 'tr-TR' : 'en-US'
  const route = path.split('/').filter(Boolean)
  const view = (NAV.includes(route[0] as View) ? route[0] : 'overview') as View
  const today = todayISO()

  /* Para her iki dilde de simgeyle başlar: "₺326.400" / "₺326,400", kısa biçim
     "₺1,4 Mn" / "₺1.4 M". `style:'currency'` en-US'ta "TRY" kodu basıyordu. */
  const money = (value: number, short = false) =>
    short && Math.abs(value) >= 1_000_000
      ? `₺${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(value / 1_000_000)} ${locale === 'TR' ? 'Mn' : 'M'}`
      : `${value < 0 ? '−' : ''}₺${new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }).format(Math.abs(value))}`
  const num = (value: number, digits = 0) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  /** Yüzde: Türkçede işaret önde (%75), İngilizcede sonda (75%) */
  const pct = (value: number, digits = 0) => locale === 'TR' ? `%${num(value, digits)}` : `${num(value, digits)}%`
  /** Gün sayısı: İngilizce tekil/çoğul ayrımı yapar */
  const days = (value: number) => `${num(value)} ${locale === 'TR' ? 'gün' : value === 1 ? 'day' : 'days'}`
  const dateOf = (value: string) => new Intl.DateTimeFormat(tag, { day: '2-digit', month: 'short' }).format(new Date(value))
  const label = (key: VarianceCause) => causeLabels[key][locale]
  /** Tohum metni: İngilizcede sözlükten, Türkçede olduğu gibi */
  const t = (text: string | undefined) => (text && locale === 'EN' ? seedEN[text] ?? text : text) ?? ''

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const navigate = (next: string) => {
    setPath(next)
    history.pushState({}, '', `#/demo/raf/${next}`)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.rf-main')?.scrollTo({ top: 0 }))
  }

  // Dar ekranda menü yatay kayar; etkin sekme görünür alana getirilir
  useEffect(() => {
    if (!window.matchMedia('(max-width: 880px)').matches) return
    const nav = document.querySelector<HTMLElement>('.rf-side nav')
    const active = nav?.querySelector<HTMLElement>('button.active')
    if (!nav || !active) return
    const target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
    nav.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }, [view])

  const clone = (value: RafState): RafState => JSON.parse(JSON.stringify(value))

  const commit = (next: RafState, message?: string, undoable = false) => {
    const previous = undoable ? state : undefined
    next.lastUpdated = new Date().toISOString()
    setState(next)
    saveRafState(next)
    if (message) setNotice({ text: message, undo: previous })
  }

  const undo = () => {
    if (!notice?.undo) return
    const previous = notice.undo
    setState(previous)
    saveRafState(previous)
    setNotice({ text: locale === 'TR' ? 'Karar geri alındı.' : 'Decision reverted.' })
  }

  const abc = useMemo(() => abcMap(state), [state])
  const accuracy = countAccuracy(state)
  const compliance = planCompliance(state, today)
  const overdue = overdueTasks(state, today)
  const queue = useMemo(() => varianceQueue(state, today), [state, today])
  const shownAccuracy = useCountUp(accuracy ? accuracy.ratio * 100 : 0)

  /* -------------------------------------------------------------- işlemler */

  const openCount = (taskId: string) => {
    const task = taskOf(state, taskId)
    const sku = task ? skuOf(state, task.skuId) : undefined
    setCountQty(sku?.onHand ?? 0)
    setCountFor(taskId)
  }

  /** Sayım kaydı; tolerans dışıysa fark açılır */
  const recordCount = (taskId: string, quantity: number) => {
    const next = clone(state)
    const task = next.tasks.find(item => item.id === taskId)!
    const sku = skuOf(next, task.skuId)!
    const cls = abc.get(task.skuId) || 'C'
    const isRecount = task.countedQty !== undefined

    if (isRecount) {
      task.recountQty = quantity
      task.recountAt = today
      task.recountBy = 'Demo Kullanıcı'
    } else {
      task.countedQty = quantity
      task.countedAt = today
      task.countedBy = 'Demo Kullanıcı'
    }

    const difference = sku.onHand - quantity
    const withinTolerance = Math.abs(difference) <= toleranceQty(sku, cls)

    next.ledger.unshift({
      id: `lg-${Date.now()}`, skuId: sku.id, type: isRecount ? 'recount' : 'count',
      title: isRecount ? (locale === 'TR' ? 'Yeniden sayım kaydedildi' : 'Recount recorded') : (locale === 'TR' ? 'Sayım kaydedildi' : 'Count recorded'),
      detail: `${sku.code} · ${num(quantity)} ${t(sku.unit)} ${locale === 'TR' ? 'sayıldı, sistemde' : 'counted, system holds'} ${num(sku.onHand)}`,
      occurredAt: today, actor: 'Demo Kullanıcı'
    })

    const existing = next.variances.find(item => item.taskId === taskId && item.status !== 'resolved')
    if (difference !== 0 && !withinTolerance) {
      if (existing) {
        existing.difference = difference
        existing.value = Math.abs(difference) * sku.unitCost
        existing.status = 'open'
      } else {
        next.variances.unshift({
          id: `var-${Date.now()}`, taskId, skuId: sku.id, difference,
          value: Math.abs(difference) * sku.unitCost, status: 'open', openedAt: today
        })
        next.ledger.unshift({
          id: `lg-${Date.now()}-v`, skuId: sku.id, type: 'variance',
          title: locale === 'TR' ? 'Fark açıldı' : 'Variance opened',
          detail: `${num(Math.abs(difference))} ${t(sku.unit)} · ${money(Math.abs(difference) * sku.unitCost)}`,
          occurredAt: today, actor: 'Demo Kullanıcı'
        })
      }
    } else if (existing) {
      // İkinci sayım tolerans içinde kaldı: fark kapanır, stoğa dokunulmaz
      existing.status = 'resolved'
      existing.cause = 'recount'
      existing.resolvedAt = today
      existing.resolvedBy = 'Demo Kullanıcı'
    }

    commit(next, withinTolerance
      ? (locale === 'TR' ? 'Sayım tolerans içinde, fark açılmadı.' : 'Count is within tolerance; no variance opened.')
      : (locale === 'TR' ? 'Tolerans aşıldı, fark kaydı açıldı.' : 'Tolerance exceeded; a variance was opened.'))
    setCountFor(null)
  }

  const openResolve = (varianceId: string) => {
    const row = queue.find(item => item.variance.id === varianceId)
    setCause(row?.explained ? 'pending' : 'shrinkage')
    setCauseNote('')
    setResolveFor(varianceId)
  }

  /** Farkı nedeniyle kapat; stok yalnızca gerçek kayıp ve kayıt hatasında düzeltilir */
  const resolveVariance = (varianceId: string, selected: VarianceCause, note: string) => {
    const next = clone(state)
    const variance = next.variances.find(item => item.id === varianceId)!
    const sku = skuOf(next, variance.skuId)!
    const adjusts = causeAdjusts[selected]

    variance.status = 'resolved'
    variance.cause = selected
    variance.note = note
    variance.resolvedAt = today
    variance.resolvedBy = 'Demo Kullanıcı'
    variance.adjusted = adjusts

    if (adjusts) {
      sku.onHand -= variance.difference
      next.ledger.unshift({
        id: `lg-${Date.now()}-a`, skuId: sku.id, type: 'adjustment',
        title: locale === 'TR' ? 'Stok düzeltmesi işlendi' : 'Stock adjustment posted',
        detail: `${num(Math.abs(variance.difference))} ${t(sku.unit)} · ${money(variance.value)} · ${label(selected)}`,
        occurredAt: today, actor: 'Demo Kullanıcı'
      })
    } else {
      next.ledger.unshift({
        id: `lg-${Date.now()}-n`, skuId: sku.id, type: 'variance',
        title: locale === 'TR' ? 'Fark stok düzeltmeden kapatıldı' : 'Variance closed without adjustment',
        detail: `${label(selected)} · ${note || (locale === 'TR' ? 'Stok miktarı değiştirilmedi.' : 'Quantity left unchanged.')}`,
        occurredAt: today, actor: 'Demo Kullanıcı'
      })
    }

    commit(next, adjusts
      ? (locale === 'TR' ? `Stok düzeltildi ve neden "${label(selected)}" olarak kaydedildi.` : `Stock adjusted; cause recorded as "${label(selected)}".`)
      : (locale === 'TR' ? `Neden "${label(selected)}": stok düzeltilmedi, kayıt tutuldu.` : `Cause "${label(selected)}": stock untouched, record kept.`), true)
    setResolveFor(null)
  }

  /* --------------------------------------------------------------- ekranlar */

  const Kpi = ({ index, title, value, foot, tone = '' }: { index: number; title: string; value: React.ReactNode; foot: React.ReactNode; tone?: string }) => (
    <article className={`rf-kpi dk-rise ${tone}`} style={stagger(index)}>
      <span>{title}</span>
      <strong className="dk-num">{value}</strong>
      <small>{foot}</small>
    </article>
  )

  const renderOverview = () => {
    const series = shrinkSeries(state, 8)
    const max = Math.max(...series, 1)
    const breakdown = causeBreakdown(state)
    const totalCauses = breakdown.reduce((sum, item) => sum + item.count, 0)
    return (
      <>
        <header className="rf-head">
          <div>
            <span>{locale === 'TR' ? 'SAYIM KONTROLÜ' : 'COUNT CONTROL'} / {dateOf(today)}</span>
            <h1>{locale === 'TR' ? 'Stok kaydı sahayla ne kadar örtüşüyor?' : 'How closely does the record match the floor?'}</h1>
            <p>{locale === 'TR'
              ? 'Doğruluk, plan uyumu ve açık farklar tek görünümde; her gösterge hangi kayıttan geldiğini söyler.'
              : 'Accuracy, plan compliance and open variances in one view; every figure states the record it comes from.'}</p>
          </div>
          <button className="rf-btn primary" onClick={() => navigate('variances')}>
            {locale === 'TR' ? 'Farkları aç' : 'Open variances'} <Icon name="arrow" size={16} />
          </button>
        </header>

        <section className="rf-kpis">
          <Kpi index={0} title={c.accuracy}
            value={accuracy ? pct(shownAccuracy, 1) : '—'}
            foot={accuracy ? `${accuracy.within}/${accuracy.counted} ${c.within}` : (locale === 'TR' ? 'sayım yok' : 'no counts')} />
          <Kpi index={1} title={c.compliance}
            value={compliance ? pct(compliance.ratio * 100) : '—'}
            foot={compliance ? `${compliance.done}/${compliance.due} ${locale === 'TR' ? 'terminli görev' : 'due tasks'}` : '—'}
            tone={compliance && compliance.ratio < 0.8 ? 'warn' : ''} />
          <Kpi index={2} title={c.openVariance} value={money(openVarianceValue(state), true)}
            foot={`${queue.length} ${locale === 'TR' ? 'açık fark' : queue.length === 1 ? 'open variance' : 'open variances'}`}
            tone={openVarianceValue(state) ? 'bad' : ''} />
          <Kpi index={3} title={c.shrink} value={money(shrinkageValue(state), true)}
            foot={locale === 'TR' ? 'kayıp olarak kapatılan' : 'closed as shrinkage'} />
          <Kpi index={4} title={c.overdue} value={overdue.length}
            foot={overdue.length ? `${locale === 'TR' ? 'en eskisi' : 'oldest'} ${days(daysBetween(overdue[0].dueAt, today))}` : (locale === 'TR' ? 'gecikme yok' : 'none overdue')}
            tone={overdue.length ? 'warn' : ''} />
        </section>

        <section className="rf-grid">
          <article className="rf-panel dk-rise" style={stagger(5)}>
            <header><h2>{c.causeDist}</h2><small>{locale === 'TR' ? 'kapatılan farklar' : 'closed variances'}</small></header>
            {totalCauses ? (
              <div className="rf-causes">
                {breakdown.filter(item => item.count).map((item, index) => (
                  <div key={item.cause} className="rf-cause-row">
                    <span>{label(item.cause)}</span>
                    <i><u className="dk-meter" style={{ transform: `scaleX(${item.count / totalCauses})`, transitionDelay: `${index * 70}ms` }} /></i>
                    <b className="dk-num">{item.count}</b>
                    <em className="dk-num">{money(item.value)}</em>
                  </div>
                ))}
              </div>
            ) : <Empty title={locale === 'TR' ? 'Kapatılmış fark yok' : 'No closed variances'} detail={locale === 'TR' ? 'Farkları nedeniyle kapattıkça burada hangi sorunun tekrar ettiği görünür.' : 'As you close variances with a cause, the recurring problem shows up here.'} />}
            <footer className="rf-method">
              {c.method}: {locale === 'TR'
                ? 'yalnızca nedeni kaydedilmiş ve kapatılmış farklar sayılır. Açık farkların nedeni henüz belli değildir.'
                : 'only closed variances with a recorded cause are counted. Open variances have no cause yet.'}
            </footer>
          </article>

          <aside className="rf-panel dk-rise" style={stagger(6)}>
            <header><h2>{c.shrink}</h2><small>{locale === 'TR' ? 'haftalık' : 'weekly'}</small></header>
            <div className="rf-spark">
              {series.map((value, index) => (
                <i key={index} className="dk-bar" style={{ height: `${Math.max(4, (value / max) * 100)}%`, ['--dk-i' as string]: index }}
                  title={`${index === series.length - 1 ? (locale === 'TR' ? 'bu hafta' : 'this week') : `-${series.length - 1 - index} ${locale === 'TR' ? 'hafta' : 'wk'}`}: ${money(value)}`} />
              ))}
            </div>
            <dl className="rf-spark-foot">
              <div><dt>{locale === 'TR' ? 'Bu hafta' : 'This week'}</dt><dd className="dk-num">{money(series[series.length - 1])}</dd></div>
              <div><dt>{locale === 'TR' ? 'En yüksek' : 'Peak'}</dt><dd className="dk-num">{money(max)}</dd></div>
            </dl>
          </aside>

          <article className="rf-panel dk-rise" style={stagger(7)}>
            <header><h2>{c.pendingTitle}</h2><b>{state.pending.length}</b></header>
            {state.pending.length ? state.pending.map((movement, index) => {
              const sku = skuOf(state, movement.skuId)
              return (
                <div key={movement.id} className="rf-pending dk-row" style={stagger(index)}>
                  <span className={`rf-tag is-${movement.kind}`}>{movement.kind === 'receipt' ? (locale === 'TR' ? 'Mal kabul' : 'Receipt') : (locale === 'TR' ? 'Sevk' : 'Issue')}</span>
                  <div>
                    <strong>{sku?.code} · {t(sku?.name)}</strong>
                    <small>{t(movement.note)}</small>
                  </div>
                  <b className="dk-num">{movement.kind === 'receipt' ? '+' : '−'}{num(movement.quantity)}</b>
                  <em title={movement.createdAt}>{movement.reference}</em>
                </div>
              )
            }) : <Empty title={locale === 'TR' ? 'İşlenmemiş hareket yok' : 'No unposted movements'} />}
          </article>
        </section>
      </>
    )
  }

  const planRows = useMemo(() => state.tasks.map(task => {
    const sku = skuOf(state, task.skuId)!
    const cls = abc.get(task.skuId) || 'C'
    return { task, sku, abc: cls, due: daysBetween(task.dueAt, today), counted: isCounted(task) }
  }), [state, abc, today])

  const planSort = useSort(planRows, {
    code: row => row.sku.code,
    name: row => row.sku.name,
    abc: row => ({ A: 3, B: 2, C: 1 })[row.abc],
    location: row => row.task.location,
    due: row => row.due,
    value: row => annualValue(row.sku)
  }, { key: 'due', direction: 'desc' })

  const renderPlan = () => (
    <>
      <header className="rf-head">
        <div>
          <span>{locale === 'TR' ? 'SAYIM PLANI' : 'COUNT PLAN'} / {planRows.length} {locale === 'TR' ? 'GÖREV' : 'TASKS'}</span>
          <h1>{c.planTitle}</h1>
          <p>{c.planLead}</p>
        </div>
      </header>
      <section className="rf-panel">
        <div className="rf-table-wrap">
          <table className="rf-table">
            <thead>
              <tr>
                <SortHeader sortKey="code" sort={planSort.sort} onToggle={planSort.toggle}>{c.sku}</SortHeader>
                <SortHeader sortKey="abc" sort={planSort.sort} onToggle={planSort.toggle}>{c.abc}</SortHeader>
                <SortHeader sortKey="location" sort={planSort.sort} onToggle={planSort.toggle}>{c.location}</SortHeader>
                <SortHeader sortKey="value" sort={planSort.sort} onToggle={planSort.toggle} align="right">{locale === 'TR' ? 'Yıllık değer' : 'Annual value'}</SortHeader>
                <th className="right">{c.tolerance}</th>
                <SortHeader sortKey="due" sort={planSort.sort} onToggle={planSort.toggle}>{c.due}</SortHeader>
                <th>{c.status}</th>
                <th>{c.action}</th>
              </tr>
            </thead>
            <tbody>
              {planSort.sorted.map((row, index) => (
                <tr key={row.task.id} className="dk-row" style={stagger(index)}>
                  <td className="rf-col-main"><b>{row.sku.code}</b><small title={t(row.sku.name)}>{t(row.sku.name)}</small></td>
                  <td><span className={`rf-abc is-${row.abc.toLowerCase()}`} title={`${locale === 'TR' ? 'Sayım periyodu' : 'Count interval'}: ${days(countIntervalDays[row.abc])}`}>{row.abc}</span></td>
                  <td><code>{row.task.location}</code></td>
                  {/* Sütun içinde tek biçim: "₺1.401.600" ile "₺1,4 Mn" yan yana durmasın */}
                  <td className="right dk-num">{money(annualValue(row.sku))}</td>
                  <td className="right dk-num rf-tol">±{num(toleranceQty(row.sku, row.abc), 0)}<small>{pct(tolerancePercent[row.abc])}</small></td>
                  <td className={`rf-date ${row.due > 0 && !row.counted ? 'bad' : ''}`}>{dateOf(row.task.dueAt)}{row.due > 0 && !row.counted && <small className="bad">{days(row.due)}</small>}</td>
                  <td>
                    {row.counted
                      ? <span className="rf-state is-done"><Icon name="check" size={12} />{num(row.task.recountQty ?? row.task.countedQty!)} {t(row.sku.unit)}</span>
                      : <span className="rf-state is-wait">{locale === 'TR' ? 'Bekliyor' : 'Waiting'}</span>}
                  </td>
                  <td className="rf-actions">
                    {/* Sayılmış görevde yeni giriş her zaman yeniden sayımdır; düğme ile
                        diyalog başlığı aynı şeyi söyler */}
                    <button className={`rf-btn tiny ${row.counted && needsRecount(state, row.task, row.abc) ? 'primary' : ''}`} onClick={() => openCount(row.task.id)}>
                      {row.counted ? c.recount : c.count}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="rf-method">
          {c.method}: {locale === 'TR'
            ? 'yıllık değer = birim maliyet × yıllık hareket. Kümülatif değerin ilk %70’i A, %90’a kadarı B, kalanı C. A ayda bir, B üç ayda bir, C yılda bir sayılır.'
            : 'annual value = unit cost × yearly movements. The first 70% of cumulative value is A, up to 90% is B, the rest is C. A monthly, B quarterly, C yearly.'}
        </footer>
      </section>
    </>
  )

  const renderVariances = () => {
    if (route[1]) {
      const row = queue.find(item => item.variance.id === route[1])
        || state.variances.filter(v => v.id === route[1]).map(variance => {
          const sku = skuOf(state, variance.skuId)!
          return { variance, sku, task: taskOf(state, variance.taskId)!, abc: abc.get(variance.skuId) || 'C' as AbcClass, age: daysBetween(variance.openedAt, today), recountRequired: false, explained: false, priority: 0 }
        })[0]
      if (row) return renderVarianceDetail(row)
    }
    return (
      <>
        <header className="rf-head">
          <div>
            <span>{locale === 'TR' ? 'FARK KUYRUĞU' : 'VARIANCE QUEUE'} / {queue.length}</span>
            <h1>{c.varTitle}</h1>
            <p>{c.varLead}</p>
          </div>
        </header>
        <section className="rf-panel">
          <div className="rf-table-wrap">
            <table className="rf-table">
              <thead>
                <tr>
                  <th className="rf-col-main">{c.sku}</th><th>{c.abc}</th>
                  <th className="right">{c.system}</th><th className="right">{c.counted}</th><th className="right">{c.diff}</th>
                  <th className="right">{c.value}</th><th>{c.status}</th><th>{c.action}</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((row, index) => (
                  <tr key={row.variance.id} className="dk-row" style={stagger(index)}>
                    <td className="rf-col-main"><b>{row.sku.code}</b><small title={t(row.sku.name)}>{t(row.sku.name)}</small></td>
                    <td><span className={`rf-abc is-${row.abc.toLowerCase()}`}>{row.abc}</span></td>
                    <td className="right dk-num">{num(row.sku.onHand)}</td>
                    <td className="right dk-num">{num(row.task.recountQty ?? row.task.countedQty ?? 0)}</td>
                    <td className="right dk-num"><b className={row.variance.difference > 0 ? 'bad' : 'ok'}>{row.variance.difference > 0 ? '−' : '+'}{num(Math.abs(row.variance.difference))}</b></td>
                    <td className="right dk-num"><b>{money(row.variance.value)}</b></td>
                    <td>
                      {row.recountRequired
                        ? <span className="rf-state is-recount" title={`${locale === 'TR' ? 'Tolerans' : 'Tolerance'} ±${num(toleranceQty(row.sku, row.abc), 0)}`}>{c.needRecount}</span>
                        : row.explained
                          ? <span className="rf-state is-explained">{c.explained}</span>
                          : <span className="rf-state is-open">{days(row.age)}</span>}
                    </td>
                    <td className="rf-actions">
                      {row.recountRequired
                        ? <button className="rf-btn tiny" onClick={() => openCount(row.task.id)}>{c.recount}</button>
                        : <button className="rf-btn tiny primary" onClick={() => navigate(`variances/${row.variance.id}`)}>{c.open}</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!queue.length && (
              <Empty
                title={locale === 'TR' ? 'Açık fark yok' : 'No open variances'}
                detail={locale === 'TR' ? 'Sayımların hepsi tolerans içinde kaldı ya da tüm farklar nedeniyle kapatıldı.' : 'Every count came in within tolerance, or all variances were closed with a cause.'}
              />
            )}
          </div>
          <footer className="rf-method">
            {c.method}: {locale === 'TR'
              ? 'sıra fark değeri × yaş ağırlığıyla kurulur. Tolerans dışı ilk sayım önce yeniden sayılır; tek sayımla stok düzeltilmez.'
              : 'ranked by variance value × age weight. A first count beyond tolerance is recounted before any adjustment.'}
          </footer>
        </section>
      </>
    )
  }

  const renderVarianceDetail = (row: ReturnType<typeof varianceQueue>[number]) => {
    const { variance, sku, task } = row
    const pending = pendingFor(state, sku.id)
    const events = state.ledger.filter(entry => entry.skuId === sku.id)
    return (
      <>
        <header className="rf-head">
          <div>
            <span>{sku.code} · {task.location}</span>
            <h1>{t(sku.name)}</h1>
            <p>{locale === 'TR' ? 'Sınıf' : 'Class'} {row.abc} · {locale === 'TR' ? 'tolerans' : 'tolerance'} ±{num(toleranceQty(sku, row.abc), 0)} {t(sku.unit)} · {locale === 'TR' ? 'fark' : 'variance'} {num(Math.abs(variance.difference))} {t(sku.unit)}</p>
          </div>
          <div className="rf-head-actions">
            <button className="rf-btn" onClick={() => navigate('variances')}>{c.back}</button>
            {variance.status !== 'resolved' && (
              row.recountRequired
                ? <button className="rf-btn primary" onClick={() => openCount(task.id)}>{c.recount}</button>
                : <button className="rf-btn primary" onClick={() => openResolve(variance.id)}>{c.resolve}</button>
            )}
          </div>
        </header>

        <section className="rf-detail">
          <article className="rf-panel dk-rise" style={stagger(0)}>
            <header><h2>{locale === 'TR' ? 'Sayım karşılaştırması' : 'Count comparison'}</h2></header>
            <div className="rf-compare">
              <div><small>{c.system}</small><b className="dk-num">{num(sku.onHand)}</b><span>{t(sku.unit)}</span></div>
              <div><small>{locale === 'TR' ? '1. sayım' : 'First count'}</small><b className="dk-num">{num(task.countedQty ?? 0)}</b><span>{task.countedBy}</span></div>
              {task.recountQty !== undefined && <div><small>{locale === 'TR' ? '2. sayım' : 'Recount'}</small><b className="dk-num">{num(task.recountQty)}</b><span>{task.recountBy}</span></div>}
              <div className="is-diff"><small>{c.diff}</small><b className="dk-num">{variance.difference > 0 ? '−' : '+'}{num(Math.abs(variance.difference))}</b><span>{money(variance.value)}</span></div>
            </div>
            {row.recountRequired && (
              <p className="rf-rule is-warn">
                <Icon name="variances" size={15} />
                {locale === 'TR'
                  ? `Fark toleransı (±${num(toleranceQty(sku, row.abc), 0)} ${sku.unit}) aşıyor. Tek sayımla stok düzeltilmez; önce yeniden sayım gerekir.`
                  : `The variance exceeds tolerance (±${num(toleranceQty(sku, row.abc), 0)} ${t(sku.unit)}). Stock is not adjusted on a single count; a recount comes first.`}
              </p>
            )}
            {row.explained && (
              <p className="rf-rule is-info">
                <Icon name="box" size={15} />
                {locale === 'TR'
                  ? 'İşlenmemiş bir hareket bu farkı açıklıyor olabilir. Hareket işlendiğinde fark kendiliğinden kapanır; stoğu şimdi düzeltmek çift kayıt üretir.'
                  : 'An unposted movement may explain this variance. It closes itself once the movement posts; adjusting now would double-count.'}
              </p>
            )}
          </article>

          <aside className="rf-panel dk-rise" style={stagger(1)}>
            <header><h2>{c.pendingTitle}</h2><b>{pending.length}</b></header>
            {pending.length ? pending.map(movement => (
              <div key={movement.id} className="rf-pending">
                <span className={`rf-tag is-${movement.kind}`}>{movement.kind === 'receipt' ? (locale === 'TR' ? 'Mal kabul' : 'Receipt') : (locale === 'TR' ? 'Sevk' : 'Issue')}</span>
                <div><strong>{movement.reference}</strong><small>{t(movement.note)}</small></div>
                <b className="dk-num">{movement.kind === 'receipt' ? '+' : '−'}{num(movement.quantity)}</b>
              </div>
            )) : <Empty title={locale === 'TR' ? 'İşlenmemiş hareket yok' : 'No unposted movements'} detail={locale === 'TR' ? 'Bu ürün için bekleyen mal kabul veya sevk bulunmuyor.' : 'No pending receipt or issue for this item.'} />}
          </aside>

          <article className="rf-panel dk-rise" style={stagger(2)}>
            <header><h2>{c.ledger}</h2><small>{events.length}</small></header>
            <ol className="rf-ledger">
              {events.map((entry, index) => (
                <li key={entry.id} className={`is-${entry.type} dk-row`} style={stagger(index)}>
                  <b>{t(entry.title)}</b>
                  <p>{t(entry.detail)}</p>
                  <small title={entry.occurredAt}>{entry.actor} · {relativeTime(entry.occurredAt, tag)}</small>
                </li>
              ))}
              {!events.length && <Empty title={c.noRecords} />}
            </ol>
          </article>
        </section>
      </>
    )
  }

  const renderHistory = () => (
    <>
      <header className="rf-head">
        <div>
          <span>{locale === 'TR' ? 'HAREKET GEÇMİŞİ' : 'ACTIVITY'} / {state.ledger.length}</span>
          <h1>{locale === 'TR' ? 'Her sayım ve düzeltme kayıtta' : 'Every count and adjustment on record'}</h1>
          <p>{locale === 'TR' ? 'Kim, ne zaman, hangi gerekçeyle. Stok düzeltmesi yapılmayan kararlar da burada durur.' : 'Who, when and on what grounds. Decisions that left stock untouched are recorded here too.'}</p>
        </div>
      </header>
      <section className="rf-panel">
        <ol className="rf-ledger is-wide">
          {state.ledger.map((entry, index) => {
            const sku = skuOf(state, entry.skuId)
            const detail = t(entry.detail)
            // Ayrıntı zaten ürün koduyla başlıyorsa kod ikinci kez yazılmaz
            const prefix = sku && !detail.startsWith(sku.code) ? `${sku.code} · ` : ''
            return (
              <li key={entry.id} className={`is-${entry.type} dk-row`} style={stagger(index)}>
                <b>{t(entry.title)}</b>
                <p>{prefix}{detail}</p>
                <small title={entry.occurredAt}>{entry.actor} · {relativeTime(entry.occurredAt, tag)}</small>
              </li>
            )
          })}
          {!state.ledger.length && <Empty title={c.noRecords} />}
        </ol>
      </section>
    </>
  )

  /* ------------------------------------------------------------ diyaloglar */

  const countTask = countFor ? taskOf(state, countFor) : null
  const countSku = countTask ? skuOf(state, countTask.skuId) : null
  const isRecountDialog = Boolean(countTask?.countedQty !== undefined)
  const resolveRow = resolveFor ? queue.find(item => item.variance.id === resolveFor) : null

  const content = view === 'overview' ? renderOverview()
    : view === 'plan' ? renderPlan()
      : view === 'variances' ? renderVariances()
        : renderHistory()

  return (
    <div className="rf-app dk">
      <aside className="rf-side">
        <div className="rf-brand"><i><Icon name="box" size={19} /></i><span><b>{c.brand}</b><small>{c.tagline}</small></span></div>
        <nav>
          {NAV.map(key => (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => navigate(key)}>
              <Icon name={key} size={17} />{c.nav[key]}
              {key === 'variances' && queue.length > 0 && <i className="rf-badge">{queue.length}</i>}
            </button>
          ))}
        </nav>
        <footer>
          <small>{c.accuracy}</small>
          <b className="dk-num">{accuracy ? pct(accuracy.ratio * 100, 1) : '—'}</b>
          <i><u className="dk-meter" style={{ transform: `scaleX(${accuracy ? accuracy.ratio : 0})` }} /></i>
        </footer>
      </aside>

      <section className="rf-shell">
        <header className="rf-topbar">
          <span className="rf-workspace"><i />{c.workspace}</span>
          <div className="rf-topbar-tools">
            <button className="rf-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')}><b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span></button>
            <button className="rf-btn tiny" onClick={() => { setState(resetRafState()); setNotice({ text: locale === 'TR' ? 'Demo verisi başlangıç durumuna getirildi.' : 'Demo data restored.' }) }}>
              <Icon name="reset" size={14} />{c.reset}
            </button>
          </div>
        </header>
        <main className="rf-main" key={view + (route[1] || '')}>
          <div className="dk-swap">{content}</div>
        </main>
      </section>

      {notice && (
        <div className="rf-notice dk-rise" role="status">
          <Icon name="check" size={15} />
          <span>{notice.text}</span>
          {notice.undo && <button type="button" className="rf-undo" onClick={undo}>{locale === 'TR' ? 'Geri al' : 'Undo'}</button>}
        </div>
      )}

      {countTask && countSku && (
        <div className="rf-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setCountFor(null) }}>
          <form className="rf-modal dk-pop" onSubmit={event => { event.preventDefault(); recordCount(countTask.id, countQty) }}>
            <h2>{isRecountDialog ? c.recountTitle : c.countTitle}</h2>
            <p>{countSku.code} · {t(countSku.name)} · <code>{countTask.location}</code></p>
            <NumberField
              label={c.countedQty} value={countQty} onChange={setCountQty} suffix={t(countSku.unit)}
              min={0} locale={tag} autoFocus
              hint={<>{c.system}: <b>{num(countSku.onHand)}</b> · {c.tolerance} ±{num(toleranceQty(countSku, abc.get(countSku.id) || 'C'), 0)}
                {countQty !== countSku.onHand && ` · ${c.diff} ${countSku.onHand - countQty > 0 ? '−' : '+'}${num(Math.abs(countSku.onHand - countQty))}`}</>}
            />
            <footer>
              <button type="button" className="rf-btn" onClick={() => setCountFor(null)}>{c.cancel}</button>
              <button type="submit" className="rf-btn primary">{c.save}</button>
            </footer>
          </form>
        </div>
      )}

      {resolveRow && (
        <div className="rf-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setResolveFor(null) }}>
          <form className="rf-modal dk-pop" onSubmit={event => { event.preventDefault(); resolveVariance(resolveRow.variance.id, cause, causeNote) }}>
            <h2>{c.resolve}</h2>
            <p>{resolveRow.sku.code} · {num(Math.abs(resolveRow.variance.difference))} {t(resolveRow.sku.unit)} · {money(resolveRow.variance.value)}</p>
            <Select
              label={c.cause} value={cause} onChange={value => setCause(value as VarianceCause)} wide
              options={(['pending', 'location', 'shrinkage', 'systemError'] as VarianceCause[]).map(key => ({
                value: key, label: label(key), hint: causeAdjusts[key] ? c.adjusts : c.noAdjust
              }))}
            />
            <p className={`rf-rule ${causeAdjusts[cause] ? 'is-warn' : 'is-info'}`}>
              <Icon name={causeAdjusts[cause] ? 'variances' : 'check'} size={15} />
              {causeAdjusts[cause]
                ? (locale === 'TR' ? `Stok ${num(Math.abs(resolveRow.variance.difference))} ${resolveRow.sku.unit} düzeltilecek ve kayıp kaydına işlenecek.` : `Stock will be adjusted by ${num(Math.abs(resolveRow.variance.difference))} ${t(resolveRow.sku.unit)} and recorded as loss.`)
                : (locale === 'TR' ? 'Stok miktarı değiştirilmez; yalnızca neden kayda geçer. Bu nedende düzeltme çift kayıt üretirdi.' : 'Quantity stays unchanged; only the cause is recorded. Adjusting here would double-count.')}
            </p>
            <TextField label={c.note} value={causeNote} onChange={setCauseNote} maxLength={140}
              placeholder={locale === 'TR' ? 'Ne bulundu?' : 'What was found?'} />
            <footer>
              <button type="button" className="rf-btn" onClick={() => setResolveFor(null)}>{c.cancel}</button>
              <button type="submit" className="rf-btn primary">{c.save}</button>
            </footer>
          </form>
        </div>
      )}
    </div>
  )
}
