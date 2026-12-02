import React, { useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { stagger, useCountUp, useTick } from '../demo-kit/motion'
import { Empty, NumberField, TextField, relativeTime } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { loadVadeState, resetVadeState, saveVadeState } from './store'
import {
  aging, collectedThisMonth, collectionQueue, creditAvailable, daysBetween, daysOverdue, dso,
  dunningBlock, findCustomer, findInvoice, isOpen, lapsedPromises, openAmount, openBalance,
  overdueBalance, promiseStats, promisedAmount, riskScore, todayISO, totalReceivables, averageTerm
} from './metrics'
import type { ActionKind, Locale, VadeState } from './types'

/* --------------------------------------------------------------- metinler */

const copy = {
  TR: {
    brand: 'VADE', tagline: 'ALACAK VE TAHSİLAT KONTROLÜ',
    nav: { overview: 'Kontrol merkezi', queue: 'Tahsilat sırası', promises: 'Ödeme sözleri', customers: 'Müşteriler' },
    reset: 'Demoyu sıfırla', workspace: 'Demo çalışma alanı',
    receivable: 'Toplam alacak', overdue: 'Vadesi geçen', dsoLabel: 'Ortalama tahsilat süresi', promised: 'Taahhüt altında', collected: 'Bu ay tahsil edilen',
    aging: 'Yaşlandırma', current: 'Vadesi gelmemiş', b1: '1–30 gün', b2: '31–60 gün', b3: '61–90 gün', b4: '90+ gün',
    queueTitle: 'Bugün kimi arayacaksınız?', queueLead: 'Sıra en büyük tutara göre değil, tutar × gecikme × risk ağırlığına göre kurulur. İtirazlı faturalar listeye girmez.',
    customer: 'Müşteri', invoice: 'Fatura', amount: 'Tutar', due: 'Vade', overdueDays: 'Gecikme', risk: 'Risk', action: 'Aksiyon',
    record: 'Tahsilat işle', promise: 'Söz al', open: 'Kartı aç',
    promisesTitle: 'Ödeme sözleri', promisesLead: 'Taahhüt tarihi geçen sözler kendiliğinden takibe düşer; kapatma kararını tahsilat sorumlusu verir.',
    kept: 'Tutuldu', broken: 'Kırıldı', openPromise: 'Açık', lapsed: 'Tarihi geçti',
    markKept: 'Tutuldu işaretle', markBroken: 'Kırıldı işaretle',
    disputesTitle: 'İtirazlar', blocked: 'Tahsilat baskısı bloke',
    riskTitle: 'Risk skoru', riskWhy: 'Skor nereden geliyor?',
    limit: 'Kredi limiti', used: 'Kullanılan', available: 'Kullanılabilir', overLimit: 'Limit aşımı',
    freeze: 'Limiti dondur', unfreeze: 'Dondurmayı kaldır', frozen: 'Limit donduruldu',
    ledger: 'Hesap hareketleri', noRecords: 'Kayıt yok', method: 'Yöntem',
    days: 'gün', term: 'Sözleşme vadesi', back: 'Listeye dön',
    payTitle: 'Tahsilat işle', payAmount: 'Tahsil edilen tutar', save: 'Kaydet', cancel: 'Vazgeç',
    promiseTitle: 'Ödeme sözü kaydet', promiseDate: 'Taahhüt tarihi', note: 'Not'
  },
  EN: {
    brand: 'VADE', tagline: 'RECEIVABLES & COLLECTIONS CONTROL',
    nav: { overview: 'Control centre', queue: 'Collection queue', promises: 'Payment promises', customers: 'Customers' },
    reset: 'Reset demo', workspace: 'Demo workspace',
    receivable: 'Total receivables', overdue: 'Overdue', dsoLabel: 'Days sales outstanding', promised: 'Under promise', collected: 'Collected this month',
    aging: 'Aging', current: 'Not yet due', b1: '1–30 days', b2: '31–60 days', b3: '61–90 days', b4: '90+ days',
    queueTitle: 'Who do you call today?', queueLead: 'The queue is ranked by amount × age × risk, not by amount alone. Disputed invoices are excluded.',
    customer: 'Customer', invoice: 'Invoice', amount: 'Amount', due: 'Due', overdueDays: 'Overdue', risk: 'Risk', action: 'Action',
    record: 'Record payment', promise: 'Take promise', open: 'Open record',
    promisesTitle: 'Payment promises', promisesLead: 'Promises past their date fall into follow-up automatically; the collector decides how to close them.',
    kept: 'Kept', broken: 'Broken', openPromise: 'Open', lapsed: 'Past date',
    markKept: 'Mark kept', markBroken: 'Mark broken',
    disputesTitle: 'Disputes', blocked: 'Dunning blocked',
    riskTitle: 'Risk score', riskWhy: 'Where does the score come from?',
    limit: 'Credit limit', used: 'Used', available: 'Available', overLimit: 'Over limit',
    freeze: 'Freeze limit', unfreeze: 'Unfreeze', frozen: 'Limit frozen',
    ledger: 'Account history', noRecords: 'No records', method: 'Method',
    days: 'days', term: 'Agreed term', back: 'Back to list',
    payTitle: 'Record payment', payAmount: 'Amount received', save: 'Save', cancel: 'Cancel',
    promiseTitle: 'Record payment promise', promiseDate: 'Promised date', note: 'Note'
  }
} as const

/* ----------------------------------------------------------------- ikonlar */

const icons = {
  overview: <path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />,
  queue: <path d="M4 6h16M4 12h11M4 18h7" />,
  promises: <><path d="M4 7h16v12H4z" /><path d="M4 11h16M9 15h6" /></>,
  customers: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5M16 7a3 3 0 0 1 0 6M18 20c0-2.2-.8-3.8-2-4.8" /></>,
  alert: <><path d="M12 3 2.7 20h18.6z" /><path d="M12 9v5M12 18h.01" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>
} as const

const Icon = ({ name, size = 18 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

/* ---------------------------------------------------------------- yardımcı */

const NAV = ['overview', 'queue', 'promises', 'customers'] as const
type View = (typeof NAV)[number]

/* Tohum verideki serbest metinler Türkçe yazıldı; İngilizce arayüzde aynı
   kayıtlar bu sözlükten okunur. Sözlükte olmayan metin olduğu gibi kalır. */
const seedEN: Record<string, string> = {
  'Tahsilat görüşmesinde sözlü taahhüt alındı.': 'Verbal promise taken during the collection call.',
  'İkinci taahhüt; kısmi ödeme sonrası kalan bakiye için.': 'Second promise; covers the balance left after the partial payment.',
  'Kalan bakiye için hafta sonuna kadar havale sözü.': 'Transfer promised for the open balance by the end of the week.',
  'Vade günü geçti, ödeme henüz görünmüyor.': 'Promised date has passed; no payment visible yet.',
  'Ay sonu tahsilat programına alındı.': 'Scheduled in the month-end payment run.',
  'Söz verilen tarihte ödendi.': 'Paid on the promised date.',
  'Eksik teslimat': 'Short delivery',
  'Fiyat farkı': 'Price difference',
  'İrsaliyede 240 koli görünüyor, müşteri 228 koli teslim aldığını bildirdi. Depo sayımı bekleniyor.': 'The delivery note lists 240 cases; the customer reports receiving 228. Warehouse count pending.',
  'Sözleşmedeki kampanya fiyatı yerine liste fiyatı faturalanmış. Satış onayı bekleniyor.': 'Invoiced at list price instead of the contracted campaign price. Awaiting sales approval.',
  'Ödeme sözü karşılanmadı': 'Payment promise broken',
  'FT-2026-004712 için verilen taahhüt tarihinde ödeme gelmedi.': 'No payment arrived on the date promised for FT-2026-004712.',
  'Fatura itirazı açıldı': 'Invoice dispute opened',
  'FT-2026-005112 eksik teslimat gerekçesiyle itiraza konu edildi.': 'FT-2026-005112 was disputed on grounds of short delivery.',
  'Kısmi tahsilat kaydedildi': 'Partial payment recorded',
  'FT-2026-005088 için ₺300.000 havale işlendi.': 'A ₺300,000 transfer was applied to FT-2026-005088.',
  'Fatura kapandı': 'Invoice settled',
  'FT-2026-005017 vadesinden 2 gün sonra tahsil edildi.': 'FT-2026-005017 was collected 2 days after its due date.',
  'Söz verilen tarihte ödendi': 'Paid on the promised date',
  'FT-2026-005248 taahhüt gününde kapandı.': 'FT-2026-005248 was settled on the promised day.'
}

export function VadeApp({ initialPath = 'overview' }: { initialPath?: string }) {
  const [path, setPath] = useState(initialPath || 'overview')
  const [locale, setLocale] = usePref<Locale>('vade.locale', 'TR')
  const [state, setState] = useState<VadeState>(() => loadVadeState())
  /** Bildirim; geri alınabilir bir karar sonrasıysa önceki durumu da taşır */
  const [notice, setNotice] = useState<{ text: string; undo?: VadeState } | null>(null)
  const [payFor, setPayFor] = useState<string | null>(null)
  const [promiseFor, setPromiseFor] = useState<string | null>(null)
  const [payAmount, setPayAmount] = useState(0)
  const [promiseDate, setPromiseDate] = useState('')
  const [promiseNote, setPromiseNote] = useState('')

  const c = copy[locale]
  const tag = locale === 'TR' ? 'tr-TR' : 'en-US'
  const route = path.split('/').filter(Boolean)
  const view = (NAV.includes(route[0] as View) ? route[0] : 'overview') as View
  const today = todayISO()

  /* Para her iki dilde de simgeyle başlar: "₺1.460.000" / "₺1,460,000".
     `style:'currency'` en-US'ta "TRY 1,460,000" basıyordu; aynı ekranda KPI'lar
     "₺9.3 M" derken tablo "TRY" demesin. */
  const money = (value: number, short = false) =>
    short && Math.abs(value) >= 1_000_000
      ? `₺${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(value / 1_000_000)} ${locale === 'TR' ? 'Mn' : 'M'}`
      : `${value < 0 ? '−' : ''}₺${new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }).format(Math.abs(value))}`
  /** Bir sütun içinde karşılaştırılan tutarlar: birim sabit (milyon ₺) */
  const moneyM = (value: number) => `₺${new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 1_000_000)} ${locale === 'TR' ? 'Mn' : 'M'}`
  const num = (value: number, digits = 0) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  /** Yüzde: Türkçede işaret önde (%43), İngilizcede sonda (43%) */
  const pct = (value: number, digits = 0) => locale === 'TR' ? `%${num(value, digits)}` : `${num(value, digits)}%`
  /** Gün sayısı: İngilizce tekil/çoğul ayrımı yapar */
  const days = (value: number) => `${num(value)} ${locale === 'TR' ? 'gün' : value === 1 ? 'day' : 'days'}`
  const dateOf = (value: string) => new Intl.DateTimeFormat(tag, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
  const monthOf = (value: string) => new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric' }).format(new Date(value))
  /** Tohum metni: İngilizcede sözlükten, Türkçede olduğu gibi */
  const t = (text: string | undefined) => (text && locale === 'EN' ? seedEN[text] ?? text : text) ?? ''

  useEffect(() => {
    if (!notice) return
    // Geri alınabilir kararda süre uzun: karar verecek zaman kalsın
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  /** Bildirimdeki geri alma: kararın öncesindeki duruma döner */
  const undo = () => {
    if (!notice?.undo) return
    const previous = notice.undo
    setState(previous)
    saveVadeState(previous)
    setNotice({ text: locale === 'TR' ? 'Karar geri alındı.' : 'Decision reverted.' })
  }

  const navigate = (next: string) => {
    setPath(next)
    history.pushState({}, '', `#/demo/vade/${next}`)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.vd-main')?.scrollTo({ top: 0 }))
  }

  // Dar ekranda menü yatay kayar; etkin sekme görünür alana getirilir
  useEffect(() => {
    if (!window.matchMedia('(max-width: 860px)').matches) return
    const nav = document.querySelector<HTMLElement>('.vd-side nav')
    const active = nav?.querySelector<HTMLElement>('button.active')
    if (!nav || !active) return
    const target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
    nav.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }, [view])

  /** @param undoable geri alınabilir bir karar mı? true ise bildirimde geri alma çıkar */
  const commit = (next: VadeState, message?: string, undoable = false) => {
    const previous = undoable ? state : undefined
    next.lastUpdated = new Date().toISOString()
    setState(next)
    saveVadeState(next)
    if (message) setNotice({ text: message, undo: previous })
  }

  const clone = (value: VadeState): VadeState => JSON.parse(JSON.stringify(value))

  /** Tahsilat modalı kalan bakiyeyle, söz modalı bugünle açılır */
  const openPay = (invoiceId: string) => {
    const invoice = findInvoice(state, invoiceId)
    setPayAmount(invoice ? openAmount(invoice) : 0)
    setPayFor(invoiceId)
  }
  const openPromise = (invoiceId: string) => {
    setPromiseDate(today)
    setPromiseNote('')
    setPromiseFor(invoiceId)
  }

  /* ------------------------------------------------------------ işlemler */

  const recordPayment = (invoiceId: string, amount: number) => {
    const next = clone(state)
    const invoice = next.invoices.find(item => item.id === invoiceId)!
    const applied = Math.min(amount, openAmount(invoice))
    invoice.paid += applied
    const customer = findCustomer(next, invoice.customerId)!
    if (!isOpen(invoice)) {
      invoice.settledAt = today
      invoice.paidLateDays = Math.max(0, daysBetween(invoice.dueAt, today))
      // Tahsilat, o faturaya bağlı açık sözü kendiliğinden kapatır
      next.promises.forEach(promise => {
        if (promise.invoiceId === invoiceId && promise.status === 'open') promise.status = 'kept'
      })
    }
    next.ledger.unshift({
      id: `lg-${Date.now()}`, customerId: invoice.customerId, type: 'payment',
      title: isOpen(invoice) ? (locale === 'TR' ? 'Kısmi tahsilat işlendi' : 'Partial payment recorded') : (locale === 'TR' ? 'Fatura kapandı' : 'Invoice settled'),
      detail: `${invoice.number} · ${money(applied)}${invoice.paidLateDays ? ` · ${locale === 'TR' ? `${days(invoice.paidLateDays)} geç` : `${days(invoice.paidLateDays)} late`}` : ''}`,
      occurredAt: today, actor: customer.owner
    })
    commit(next, locale === 'TR' ? `${money(applied)} işlendi, yaşlandırma ve risk skoru güncellendi.` : `${money(applied)} recorded; aging and risk score updated.`)
    setPayFor(null)
  }

  const addPromise = (invoiceId: string, promisedFor: string, note: string) => {
    const invoice = findInvoice(state, invoiceId)!
    const next = clone(state)
    const id = `prm-${Date.now()}`
    next.promises.unshift({
      id, customerId: invoice.customerId, invoiceId, promisedFor,
      amount: openAmount(invoice), status: 'open', createdAt: today,
      createdBy: findCustomer(state, invoice.customerId)!.owner, note
    })
    next.actions.unshift({
      id: `act-${Date.now()}`, customerId: invoice.customerId, invoiceId, kind: 'call',
      note: note || (locale === 'TR' ? 'Tahsilat görüşmesinde taahhüt alındı.' : 'Promise taken during collection call.'),
      occurredAt: today, actor: findCustomer(state, invoice.customerId)!.owner, promiseId: id
    })
    next.ledger.unshift({
      id: `lg-${Date.now()}`, customerId: invoice.customerId, type: 'promise',
      title: locale === 'TR' ? 'Ödeme sözü alındı' : 'Payment promise taken',
      detail: `${invoice.number} · ${dateOf(promisedFor)}`, occurredAt: today, actor: findCustomer(state, invoice.customerId)!.owner
    })
    commit(next, locale === 'TR' ? 'Söz kaydedildi; taahhüt tarihinde takibe düşecek.' : 'Promise recorded; it will surface on its due date.')
    setPromiseFor(null)
  }

  const closePromise = (promiseId: string, status: 'kept' | 'broken') => {
    const next = clone(state)
    const promise = next.promises.find(item => item.id === promiseId)!
    promise.status = status
    next.ledger.unshift({
      id: `lg-${Date.now()}`, customerId: promise.customerId, type: 'promise',
      title: status === 'kept' ? (locale === 'TR' ? 'Taahhüt karşılandı' : 'Promise kept') : (locale === 'TR' ? 'Taahhüt karşılanmadı' : 'Promise broken'),
      detail: `${findInvoice(next, promise.invoiceId)?.number} · ${money(promise.amount)}`,
      occurredAt: today, actor: promise.createdBy
    })
    commit(next, status === 'broken'
      ? (locale === 'TR' ? 'Kırılan taahhüt risk skoruna işlendi.' : 'Broken promise applied to the risk score.')
      : (locale === 'TR' ? 'Taahhüt tutuldu olarak kapatıldı.' : 'Promise closed as kept.'), true)
  }

  const toggleFreeze = (customerId: string) => {
    const next = clone(state)
    const customer = next.customers.find(item => item.id === customerId)!
    const risk = riskScore(next, customer, today, locale)
    customer.frozen = !customer.frozen
    customer.frozenReason = customer.frozen
      ? (locale === 'TR' ? `Risk skoru ${risk.score}; ${days(risk.oldestOverdue)} gecikme` : `Risk score ${risk.score}; ${days(risk.oldestOverdue)} overdue`)
      : undefined
    next.ledger.unshift({
      id: `lg-${Date.now()}`, customerId, type: 'limit',
      title: customer.frozen ? (locale === 'TR' ? 'Kredi limiti donduruldu' : 'Credit limit frozen') : (locale === 'TR' ? 'Limit dondurma kaldırıldı' : 'Limit unfrozen'),
      detail: customer.frozenReason || (locale === 'TR' ? 'Yeni sipariş açılabilir.' : 'New orders can be released.'),
      occurredAt: today, actor: customer.owner
    })
    commit(next, customer.frozen
      ? (locale === 'TR' ? 'Limit donduruldu; yeni sipariş açılamaz.' : 'Limit frozen; new orders are blocked.')
      : (locale === 'TR' ? 'Dondurma kaldırıldı.' : 'Freeze removed.'), true)
  }

  /* -------------------------------------------------------- hesaplamalar */

  const receivables = totalReceivables(state)
  const overdue = overdueBalance(state)
  const dsoValue = dso(state)
  const termValue = averageTerm(state)
  const buckets = aging(state)
  const queue = useMemo(() => collectionQueue(state), [state])
  const lapsed = lapsedPromises(state)
  const shownReceivables = useCountUp(receivables)
  const overdueTick = useTick(Math.round(overdue))

  const bucketRows = [
    { key: 'current', label: c.current, value: buckets.current, tone: 'ok' },
    { key: 'd1_30', label: c.b1, value: buckets.d1_30, tone: 'warn' },
    { key: 'd31_60', label: c.b2, value: buckets.d31_60, tone: 'warn' },
    { key: 'd61_90', label: c.b3, value: buckets.d61_90, tone: 'bad' },
    { key: 'd90plus', label: c.b4, value: buckets.d90plus, tone: 'bad' }
  ]
  const bucketMax = Math.max(...bucketRows.map(row => row.value), 1)

  /* ------------------------------------------------------------- ekranlar */

  const Kpi = ({ index, label, value, foot, tone = '' }: { index: number; label: string; value: React.ReactNode; foot: React.ReactNode; tone?: string }) => (
    <article className={`vd-kpi dk-rise ${tone}`} style={stagger(index)}>
      <span>{label}</span>
      <strong className="dk-num">{value}</strong>
      <small>{foot}</small>
    </article>
  )

  const renderOverview = () => (
    <>
      <header className="vd-head">
        <div>
          <span>{locale === 'TR' ? 'TAHSİLAT KONTROLÜ' : 'COLLECTIONS CONTROL'} / {dateOf(today)}</span>
          <h1>{locale === 'TR' ? 'Alacağın nerede takıldığını görün' : 'See where the money is stuck'}</h1>
          <p>{locale === 'TR'
            ? 'Yaşlandırma, ödeme sözleri ve itirazlar tek karar görünümünde; her gösterge hangi kayıttan geldiğini söyler.'
            : 'Aging, promises and disputes in one decision view; every figure states the record it comes from.'}</p>
        </div>
        <button className="vd-btn primary" onClick={() => navigate('queue')}>
          {locale === 'TR' ? 'Tahsilat sırasını aç' : 'Open collection queue'} <Icon name="arrow" size={16} />
        </button>
      </header>

      <section className="vd-kpis">
        <Kpi index={0} label={c.receivable} value={money(shownReceivables, true)} foot={`${state.invoices.filter(isOpen).length} ${locale === 'TR' ? 'açık fatura' : 'open invoices'}`} />
        <Kpi index={1} label={c.overdue} value={<span className={overdueTick.trim()}>{money(overdue, true)}</span>}
          foot={locale === 'TR' ? `toplamın ${pct(receivables ? (overdue / receivables) * 100 : 0)}'ü` : `${pct(receivables ? (overdue / receivables) * 100 : 0)} of total`} tone={overdue ? 'bad' : ''} />
        <Kpi index={2} label={c.dsoLabel}
          value={dsoValue === null ? '—' : days(dsoValue)}
          foot={termValue === null ? '—' : `${c.term} ${days(termValue)}`}
          tone={dsoValue !== null && termValue !== null && dsoValue > termValue ? 'warn' : ''} />
        <Kpi index={3} label={c.promised} value={money(promisedAmount(state), true)} foot={`${promiseStats(state).open} ${locale === 'TR' ? 'açık taahhüt' : promiseStats(state).open === 1 ? 'open promise' : 'open promises'}`} />
        <Kpi index={4} label={c.collected} value={money(collectedThisMonth(state), true)} foot={monthOf(today)} />
      </section>

      <section className="vd-grid">
        <article className="vd-panel dk-rise" style={stagger(5)}>
          <header><h2>{c.aging}</h2><small>{locale === 'TR' ? 'açık fatura bakiyeleri' : 'open invoice balances'}</small></header>
          <div className="vd-aging">
            {bucketRows.map((row, index) => (
              <div key={row.key} className="vd-aging-row">
                <span>{row.label}</span>
                <i><u className={`dk-meter ${row.tone}`} style={{ transform: `scaleX(${row.value / bucketMax})`, transitionDelay: `${index * 60}ms` }} /></i>
                <b className="dk-num">{moneyM(row.value)}</b>
              </div>
            ))}
          </div>
          <footer className="vd-method">
            {c.method}: {locale === 'TR'
              ? 'vade tarihi ile bugün arasındaki gün farkı. Kısmi tahsilatlar kalan bakiyeden düşülür.'
              : 'days between due date and today. Partial payments reduce the open balance.'}
          </footer>
        </article>

        <aside className="vd-panel dk-rise" style={stagger(6)}>
          <header><h2>{c.disputesTitle}</h2><b>{state.disputes.filter(item => item.status === 'open').length}</b></header>
          {state.disputes.filter(item => item.status === 'open').map((dispute, index) => {
            const invoice = findInvoice(state, dispute.invoiceId)
            return (
              <button key={dispute.id} className="vd-dispute dk-row" style={stagger(index)} onClick={() => navigate(`customers/${dispute.customerId}`)}>
                <span className="vd-flag"><Icon name="lock" size={14} />{c.blocked}</span>
                <strong>{invoice?.number} · {t(dispute.reason)}</strong>
                <p>{t(dispute.detail)}</p>
                <small title={dateOf(dispute.openedAt)}>{money(dispute.amount)} · {dispute.owner} · {relativeTime(dispute.openedAt, tag)}</small>
              </button>
            )
          })}
          {!state.disputes.some(item => item.status === 'open') && <p className="vd-empty">{c.noRecords}</p>}
        </aside>

        <article className="vd-panel dk-rise" style={stagger(7)}>
          <header>
            <h2>{locale === 'TR' ? 'Takibe düşen taahhütler' : 'Promises in follow-up'}</h2>
            <b className={lapsed.length ? 'bad' : ''}>{lapsed.length}</b>
          </header>
          {lapsed.length ? lapsed.map((promise, index) => {
            const invoice = findInvoice(state, promise.invoiceId)
            const customer = findCustomer(state, promise.customerId)
            return (
              <div key={promise.id} className="vd-lapsed dk-row" style={stagger(index)}>
                <div>
                  <strong>{customer?.name}</strong>
                  <small>{invoice?.number} · {money(promise.amount)} · {days(daysBetween(promise.promisedFor))} {locale === 'TR' ? 'geçti' : 'late'}</small>
                </div>
                <div className="vd-lapsed-actions">
                  <button className="vd-btn tiny" onClick={() => closePromise(promise.id, 'kept')}>{c.markKept}</button>
                  <button className="vd-btn tiny danger" onClick={() => closePromise(promise.id, 'broken')}>{c.markBroken}</button>
                </div>
              </div>
            )
          }) : <p className="vd-empty">{locale === 'TR' ? 'Tarihi geçen taahhüt yok.' : 'No lapsed promises.'}</p>}
        </article>
      </section>
    </>
  )

  const queueSort = useSort(
    queue,
    {
      priority: row => row.priority,
      customer: row => row.customer.name,
      invoice: row => row.invoice.number,
      amount: row => row.amount,
      overdue: row => row.overdue,
      risk: row => row.risk.score
    },
    { key: 'priority', direction: 'desc' }
  )

  const renderQueue = () => (
    <>
      <header className="vd-head">
        <div>
          <span>{locale === 'TR' ? 'ÖNCELİKLENDİRME' : 'PRIORITISATION'} / {queue.length} {locale === 'TR' ? 'KAYIT' : 'RECORDS'}</span>
          <h1>{c.queueTitle}</h1>
          <p>{c.queueLead}</p>
        </div>
      </header>
      <section className="vd-panel">
        <div className="vd-table-wrap">
          <table className="vd-table">
            <thead>
              <tr>
                <SortHeader sortKey="priority" sort={queueSort.sort} onToggle={queueSort.toggle}>#</SortHeader>
                <SortHeader sortKey="customer" sort={queueSort.sort} onToggle={queueSort.toggle} className="vd-col-main">{c.customer}</SortHeader>
                <SortHeader sortKey="invoice" sort={queueSort.sort} onToggle={queueSort.toggle}>{c.invoice}</SortHeader>
                <SortHeader sortKey="amount" sort={queueSort.sort} onToggle={queueSort.toggle} align="right">{c.amount}</SortHeader>
                <SortHeader sortKey="overdue" sort={queueSort.sort} onToggle={queueSort.toggle} align="right">{c.overdueDays}</SortHeader>
                <SortHeader sortKey="risk" sort={queueSort.sort} onToggle={queueSort.toggle}>{c.risk}</SortHeader>
                <th>{c.action}</th>
              </tr>
            </thead>
            <tbody>
              {queueSort.sorted.map((row, index) => (
                <tr key={row.invoice.id} className="dk-row" style={stagger(index)}>
                  <td className="vd-rank" title={locale === 'TR' ? 'Öncelik sırası' : 'Priority rank'}>{queue.indexOf(row) + 1}</td>
                  <td className="vd-col-main">
                    <button className="vd-link" title={row.customer.name} onClick={() => navigate(`customers/${row.customer.id}`)}>{row.customer.name}</button>
                    <small>{row.customer.code} · {row.customer.city}</small>
                  </td>
                  <td>
                    <b>{row.invoice.number}</b>
                    <small>{c.due} {dateOf(row.invoice.dueAt)}</small>
                  </td>
                  <td className="right"><b className="dk-num">{money(row.amount)}</b></td>
                  <td className="right"><b className={`dk-num ${row.overdue > 60 ? 'bad' : row.overdue > 30 ? 'warn' : ''}`}>{days(row.overdue)}</b></td>
                  <td><span className={`vd-risk is-${row.risk.band}`}>{row.risk.score}</span></td>
                  <td className="vd-actions">
                    {row.promise
                      ? <span className="vd-promise-chip">{locale === 'TR' ? 'Söz' : 'Promise'} {dateOf(row.promise.promisedFor)}</span>
                      : <button className="vd-btn tiny" onClick={() => openPromise(row.invoice.id)}>{c.promise}</button>}
                    <button className="vd-btn tiny primary" onClick={() => openPay(row.invoice.id)}>{c.record}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!queue.length && (
            <Empty
              title={locale === 'TR' ? 'Vadesi geçen alacak yok' : 'No overdue receivables'}
              detail={locale === 'TR'
                ? 'Tüm faturalar vadesinde. İtiraza konu faturalar bu listeye girmez; onları kontrol merkezinden görebilirsiniz.'
                : 'Every invoice is within terms. Disputed invoices are excluded here; review them from the control centre.'}
            />
          )}
        </div>
        <footer className="vd-method">
          {c.method}: {locale === 'TR'
            ? 'öncelik = kalan tutar × yaş ağırlığı (90 günde doyar) × risk ağırlığı. Açık itirazı olan faturalar sıraya girmez.'
            : 'priority = open amount × age weight (saturates at 90 days) × risk weight. Invoices under open dispute are excluded.'}
        </footer>
      </section>
    </>
  )

  const renderPromises = () => {
    const all = [...state.promises].sort((a, b) => a.promisedFor.localeCompare(b.promisedFor))
    const stats = promiseStats(state)
    return (
      <>
        <header className="vd-head">
          <div>
            <span>{locale === 'TR' ? 'TAAHHÜT TAKİBİ' : 'PROMISE TRACKING'}</span>
            <h1>{c.promisesTitle}</h1>
            <p>{c.promisesLead}</p>
          </div>
        </header>
        <section className="vd-kpis">
          <Kpi index={0} label={c.openPromise} value={stats.open} foot={money(promisedAmount(state), true)} />
          <Kpi index={1} label={c.kept} value={stats.kept} foot={stats.keptRatio === null ? '—' : `${pct(stats.keptRatio * 100)} ${locale === 'TR' ? 'tutma oranı' : 'kept rate'}`} />
          <Kpi index={2} label={c.broken} value={stats.broken} foot={locale === 'TR' ? 'risk skoruna işlenir' : 'applied to risk score'} tone={stats.broken ? 'bad' : ''} />
        </section>
        <section className="vd-panel">
          <div className="vd-table-wrap">
            <table className="vd-table">
              <thead>
                <tr><th className="vd-col-main">{c.customer}</th><th>{c.invoice}</th><th className="right">{c.amount}</th><th>{c.promiseDate}</th><th>{locale === 'TR' ? 'Durum' : 'Status'}</th><th>{c.note}</th><th>{c.action}</th></tr>
              </thead>
              <tbody>
                {all.map((promise, index) => {
                  const customer = findCustomer(state, promise.customerId)
                  const invoice = findInvoice(state, promise.invoiceId)
                  const late = promise.status === 'open' && daysBetween(promise.promisedFor) > 0
                  return (
                    <tr key={promise.id} className="dk-row" style={stagger(index)}>
                      <td className="vd-col-main"><button className="vd-link" onClick={() => navigate(`customers/${promise.customerId}`)}>{customer?.name}</button></td>
                      <td><b>{invoice?.number}</b></td>
                      <td className="right"><b className="dk-num">{money(promise.amount)}</b></td>
                      <td>{dateOf(promise.promisedFor)}{late && <small className="bad">{c.lapsed}</small>}</td>
                      <td><span className={`vd-state is-${promise.status}`}>{promise.status === 'kept' ? c.kept : promise.status === 'broken' ? c.broken : c.openPromise}</span></td>
                      <td className="vd-note" title={t(promise.note)}>{t(promise.note)}</td>
                      <td className="vd-actions">
                        {promise.status === 'open' && (
                          <>
                            <button className="vd-btn tiny" onClick={() => closePromise(promise.id, 'kept')}>{c.markKept}</button>
                            <button className="vd-btn tiny danger" onClick={() => closePromise(promise.id, 'broken')}>{c.markBroken}</button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </>
    )
  }

  const renderCustomers = () => {
    const selected = route[1] ? findCustomer(state, route[1]) : undefined
    if (selected) return renderCustomerDetail(selected.id)
    const rows = state.customers
      .map(customer => ({ customer, risk: riskScore(state, customer, today, locale), balance: openBalance(state, customer.id), over: overdueBalance(state, customer.id) }))
      .sort((a, b) => b.risk.score - a.risk.score)
    return (
      <>
        <header className="vd-head">
          <div>
            <span>{locale === 'TR' ? 'MÜŞTERİ PORTFÖYÜ' : 'CUSTOMER PORTFOLIO'} / {rows.length}</span>
            <h1>{locale === 'TR' ? 'Risk sırasına göre müşteriler' : 'Customers by risk'}</h1>
            <p>{locale === 'TR' ? 'Risk skoru ödeme geçmişi, taahhüt davranışı, gecikme yaşı ve limit kullanımından üretilir.' : 'The risk score is built from payment history, promise behaviour, overdue age and limit utilisation.'}</p>
          </div>
        </header>
        <section className="vd-cards">
          {rows.map(({ customer, risk, balance, over }, index) => (
            <button key={customer.id} className="vd-card dk-rise" style={stagger(index)} onClick={() => navigate(`customers/${customer.id}`)}>
              <header>
                <span className={`vd-risk is-${risk.band}`}>{risk.score}</span>
                <span className={`vd-seg is-${customer.segment}`}>{customer.segment === 'key' ? (locale === 'TR' ? 'Kilit' : 'Key') : customer.segment === 'watch' ? (locale === 'TR' ? 'İzlemede' : 'Watch') : (locale === 'TR' ? 'Standart' : 'Standard')}</span>
              </header>
              <h3>{customer.name}</h3>
              <p>{customer.code} · {customer.city} · {customer.owner}</p>
              {/* Kart içinde tutarlar aynı biçimde: "₺2,6 Mn" ile "₺603.000" yan yana durmasın */}
              <dl>
                <div><dt>{locale === 'TR' ? 'Açık bakiye' : 'Open balance'}</dt><dd className="dk-num">{money(balance)}</dd></div>
                <div><dt>{c.overdue}</dt><dd className={`dk-num ${over ? 'bad' : ''}`}>{money(over)}</dd></div>
                <div><dt>{creditAvailable(state, customer) < 0 ? c.overLimit : c.available}</dt><dd className={`dk-num ${creditAvailable(state, customer) < 0 ? 'bad' : ''}`}>{money(Math.abs(creditAvailable(state, customer)))}</dd></div>
              </dl>
              {customer.frozen && <footer className="vd-frozen"><Icon name="lock" size={13} />{c.frozen}</footer>}
            </button>
          ))}
        </section>
      </>
    )
  }

  const renderCustomerDetail = (customerId: string) => {
    const customer = findCustomer(state, customerId)!
    const risk = riskScore(state, customer, today, locale)
    const invoices = state.invoices.filter(item => item.customerId === customerId).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    const events = state.ledger.filter(item => item.customerId === customerId)
    const available = creditAvailable(state, customer)
    const labels: Record<string, string> = locale === 'TR'
      ? { late: 'Ödeme geçmişi', promise: 'Taahhüt davranışı', age: 'Gecikme yaşı', limit: 'Limit kullanımı' }
      : { late: 'Payment history', promise: 'Promise behaviour', age: 'Overdue age', limit: 'Limit utilisation' }

    return (
      <>
        <header className="vd-head">
          <div>
            <span>{customer.code} · {customer.city}</span>
            <h1>{customer.name}</h1>
            <p>{customer.owner} · {c.term} {days(customer.termDays)}</p>
          </div>
          <div className="vd-head-actions">
            <button className="vd-btn" onClick={() => navigate('customers')}>{c.back}</button>
            <button className={`vd-btn ${customer.frozen ? '' : 'danger'}`} onClick={() => toggleFreeze(customer.id)}>
              <Icon name="lock" size={15} />{customer.frozen ? c.unfreeze : c.freeze}
            </button>
          </div>
        </header>

        <section className="vd-detail">
          <article className="vd-panel vd-risk-panel dk-rise" style={stagger(0)}>
            <header><h2>{c.riskTitle}</h2><span className={`vd-risk big is-${risk.band}`}>{risk.score}</span></header>
            <p className="vd-why">{c.riskWhy}</p>
            <ul className="vd-risk-breakdown">
              {risk.components.map((component, index) => (
                <li key={component.key} style={stagger(index)}>
                  <span>{labels[component.key]}</span>
                  <i><u className="dk-meter" style={{ transform: `scaleX(${component.points / component.max})`, transitionDelay: `${index * 70}ms` }} /></i>
                  <b className="dk-num">{Math.round(component.points)}<em>/{component.max}</em></b>
                  <small>{component.basis}</small>
                </li>
              ))}
            </ul>
          </article>

          <aside className="vd-panel dk-rise" style={stagger(1)}>
            <header><h2>{c.limit}</h2></header>
            <dl className="vd-limit">
              <div><dt>{c.limit}</dt><dd className="dk-num">{money(customer.creditLimit)}</dd></div>
              <div><dt>{c.used}</dt><dd className="dk-num">{money(risk.balance)}</dd></div>
              <div><dt>{available < 0 ? c.overLimit : c.available}</dt><dd className={`dk-num ${available < 0 ? 'bad' : 'ok'}`}>{money(Math.abs(available))}</dd></div>
            </dl>
            <div className="vd-limit-bar">
              <i><u className={`dk-meter ${risk.utilisation >= 1 ? 'bad' : risk.utilisation >= 0.85 ? 'warn' : ''}`} style={{ transform: `scaleX(${Math.min(1, risk.utilisation)})` }} /></i>
              <span className="dk-num">{pct(risk.utilisation * 100)}</span>
            </div>
            {customer.frozen && <p className="vd-frozen-note"><Icon name="lock" size={13} />{customer.frozenReason}</p>}
          </aside>

          <article className="vd-panel dk-rise" style={stagger(2)}>
            <header><h2>{locale === 'TR' ? 'Faturalar' : 'Invoices'}</h2><small>{invoices.filter(isOpen).length} {locale === 'TR' ? 'açık' : 'open'}</small></header>
            <div className="vd-table-wrap">
              <table className="vd-table compact">
                <thead><tr><th>{c.invoice}</th><th>{c.due}</th><th className="right">{c.amount}</th><th className="right">{locale === 'TR' ? 'Kalan' : 'Open'}</th><th>{locale === 'TR' ? 'Durum' : 'Status'}</th><th>{c.action}</th></tr></thead>
                <tbody>
                  {invoices.map((invoice, index) => {
                    const blocked = dunningBlock(state, invoice.id)
                    const late = daysOverdue(invoice)
                    return (
                      <tr key={invoice.id} className="dk-row" style={stagger(index)}>
                        <td><b>{invoice.number}</b></td>
                        <td>{dateOf(invoice.dueAt)}</td>
                        <td className="right dk-num">{money(invoice.amount)}</td>
                        <td className="right dk-num"><b className={late > 30 ? 'bad' : late ? 'warn' : ''}>{money(openAmount(invoice))}</b></td>
                        <td>
                          {blocked
                            ? <span className="vd-state is-blocked"><Icon name="lock" size={12} />{c.blocked}</span>
                            : !isOpen(invoice)
                              ? <span className="vd-state is-kept" title={invoice.paidLateDays ? (locale === 'TR' ? `Vadesinden ${days(invoice.paidLateDays)} sonra ödendi` : `Paid ${days(invoice.paidLateDays)} after due`) : undefined}>{locale === 'TR' ? 'Kapandı' : 'Settled'}{invoice.paidLateDays ? ` · +${days(invoice.paidLateDays)}` : ''}</span>
                              : late
                                ? <span className="vd-state is-broken">{days(late)}</span>
                                : <span className="vd-state is-open">{locale === 'TR' ? 'Vadede' : 'Current'}</span>}
                        </td>
                        <td className="vd-actions">{isOpen(invoice) && !blocked && <button className="vd-btn tiny primary" onClick={() => openPay(invoice.id)}>{c.record}</button>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </article>

          <aside className="vd-panel dk-rise" style={stagger(3)}>
            <header><h2>{c.ledger}</h2><small>{events.length}</small></header>
            <ol className="vd-ledger">
              {events.map((event, index) => (
                <li key={event.id} className={`is-${event.type} dk-row`} style={stagger(index)}>
                  <b>{t(event.title)}</b>
                  <p>{t(event.detail)}</p>
                  <small title={dateOf(event.occurredAt)}>{event.actor} · {relativeTime(event.occurredAt, tag)}</small>
                </li>
              ))}
              {!events.length && <p className="vd-empty">{c.noRecords}</p>}
            </ol>
          </aside>
        </section>
      </>
    )
  }

  /* ------------------------------------------------------------ diyaloglar */

  const payInvoice = payFor ? findInvoice(state, payFor) : null
  const promiseInvoice = promiseFor ? findInvoice(state, promiseFor) : null

  const content = view === 'overview' ? renderOverview()
    : view === 'queue' ? renderQueue()
      : view === 'promises' ? renderPromises()
        : renderCustomers()

  return (
    <div className="vd-app dk">
      <aside className="vd-side">
        <div className="vd-brand"><i>V</i><span><b>{c.brand}</b><small>{c.tagline}</small></span></div>
        <nav>
          {NAV.map(key => (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => navigate(key)}>
              <Icon name={key} size={17} />{c.nav[key]}
              {key === 'promises' && lapsed.length > 0 && <i className="vd-badge">{lapsed.length}</i>}
            </button>
          ))}
        </nav>
        <footer>
          <div className="vd-side-total">
            <small>{c.overdue}</small>
            <b className="dk-num">{money(overdue, true)}</b>
            <i><u className="dk-meter bad" style={{ transform: `scaleX(${receivables ? overdue / receivables : 0})` }} /></i>
          </div>
        </footer>
      </aside>

      <section className="vd-shell">
        <header className="vd-topbar">
          <span className="vd-workspace"><i />{c.workspace}</span>
          <div className="vd-topbar-tools">
            <button className="vd-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')}><b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span></button>
            <button className="vd-btn tiny" onClick={() => { setState(resetVadeState()); setNotice({ text: locale === 'TR' ? 'Demo verisi başlangıç durumuna getirildi.' : 'Demo data restored.' }) }}>
              <Icon name="reset" size={14} />{c.reset}
            </button>
          </div>
        </header>
        <main className="vd-main" key={view + (route[1] || '')}>
          <div className="dk-swap">{content}</div>
        </main>
      </section>

      {notice && (
        <div className="vd-notice dk-rise" role="status">
          <Icon name="check" size={15} />
          <span>{notice.text}</span>
          {notice.undo && (
            <button type="button" className="vd-undo" onClick={undo}>
              {locale === 'TR' ? 'Geri al' : 'Undo'}
            </button>
          )}
        </div>
      )}

      {payInvoice && (
        <div className="vd-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setPayFor(null) }}>
          <form className="vd-modal dk-pop" onSubmit={event => {
            event.preventDefault()
            if (payAmount > 0) recordPayment(payInvoice.id, payAmount)
          }}>
            <h2>{c.payTitle}</h2>
            <p>{payInvoice.number} · {findCustomer(state, payInvoice.customerId)?.name}</p>
            <NumberField
              label={c.payAmount}
              value={payAmount}
              onChange={setPayAmount}
              prefix="₺"
              min={1}
              max={openAmount(payInvoice)}
              locale={tag}
              autoFocus
              hint={<>{locale === 'TR' ? 'Kalan bakiye' : 'Open balance'}: <b>{money(openAmount(payInvoice))}</b>{payAmount < openAmount(payInvoice) && ` · ${locale === 'TR' ? 'kısmi tahsilat' : 'partial payment'}`}</>}
            />
            <footer>
              <button type="button" className="vd-btn" onClick={() => setPayFor(null)}>{c.cancel}</button>
              <button type="submit" className="vd-btn primary" disabled={payAmount <= 0}>{c.save}</button>
            </footer>
          </form>
        </div>
      )}

      {promiseInvoice && (
        <div className="vd-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setPromiseFor(null) }}>
          <form className="vd-modal dk-pop" onSubmit={event => {
            event.preventDefault()
            addPromise(promiseInvoice.id, promiseDate, promiseNote)
          }}>
            <h2>{c.promiseTitle}</h2>
            <p>{promiseInvoice.number} · {money(openAmount(promiseInvoice))}</p>
            <TextField label={c.promiseDate} type="date" value={promiseDate} onChange={setPromiseDate} min={today} required autoFocus
              hint={promiseDate > today ? `${days(daysBetween(today, promiseDate))} ${locale === 'TR' ? 'sonra' : 'from now'}` : (locale === 'TR' ? 'Bugün' : 'Today')} />
            <TextField label={c.note} value={promiseNote} onChange={setPromiseNote} maxLength={120}
              placeholder={locale === 'TR' ? 'Görüşme notu' : 'Call note'} />
            <footer>
              <button type="button" className="vd-btn" onClick={() => setPromiseFor(null)}>{c.cancel}</button>
              <button type="submit" className="vd-btn primary">{c.save}</button>
            </footer>
          </form>
        </div>
      )}
    </div>
  )
}
