import React, { useEffect, useMemo, useState } from 'react'
import { usePref } from '../demo-kit/prefs'
import { stagger, useCountUp } from '../demo-kit/motion'
import { Empty, NumberField, TextField, relativeTime } from '../demo-kit/ui'
import { SortHeader, useSort } from '../demo-kit/sort'
import { loadMarjState, resetMarjState, saveMarjState } from './store'
import {
  APPROVAL_TIERS, canApprove, daysBetween, floorBreaches, levelLabel, lineMath, marginBridge, pendingQuotes,
  pendingValue, priceErosion, productOf, quoteMath, quoteOf, realisedMargin, todayISO, winRateByDiscount
} from './metrics'
import type { LedgerEntry, Locale, MarjState, Quote } from './types'

/* --------------------------------------------------------------- metinler */

const copy = {
  TR: {
    brand: 'MARJ', tagline: 'TEKLİF VE FİYAT ONAYI', workspace: 'Demo çalışma alanı', reset: 'Demoyu sıfırla',
    nav: { overview: 'Kontrol merkezi', quotes: 'Teklifler', policy: 'Onay politikası' },
    realised: 'Gerçekleşen marj', pending: 'Onay bekleyen', erosion: 'Fiyat aşınması', winRate: 'Kazanma oranı',
    quote: 'Teklif', customer: 'Müşteri', owner: 'Sorumlu', list: 'Liste', offered: 'Tutar', cost: 'Maliyet',
    margin: 'Marj', discount: 'İndirim', level: 'Onay', status: 'Durum', action: 'Aksiyon', age: 'Yaş',
    approve: 'Onayla', reject: 'Reddet', open: 'Aç', back: 'Listeye dön', days: 'gün',
    quotesTitle: 'Hangi teklif kimin onayını bekliyor?',
    quotesLead: 'Onay kademesi indirim yüzdesinden değil, nakliye dahil kalan marjdan çıkar. Ürün tabanının altında kalan tek kalem, sepet marjı iyi olsa bile teklifi serbest bırakmaz.',
    policyTitle: 'Onay eşikleri', policyLead: 'Eşikler marja bakar, indirime değil. Düşük marjlı bir üründe %10 indirim maliyetin altına inebilir; yüksek marjlıda %25 hâlâ sağlıklıdır.',
    belowFloor: 'Ürün tabanının altında', floor: 'Taban marj', bridge: 'Marj köprüsü',
    lines: 'Kalemler', product: 'Ürün', qty: 'Adet', unitPrice: 'Birim fiyat', lineTotal: 'Tutar',
    approvalChain: 'Onay zinciri', noApproval: 'Henüz onay yok', ledger: 'Hareket geçmişi', noRecords: 'Kayıt yok',
    method: 'Yöntem', winByDiscount: 'İndirim işe yarıyor mu?', sample: 'örnek',
    blocked: 'Bu teklif onaylanamaz', blockedWhy: 'Nakliye dahil marj %10’un altında. Fiyat düzeltilmeden onay zinciri işletilemez.',
    approveTitle: 'Teklifi onayla', approveNote: 'Onay notu', save: 'Onayla', cancel: 'Vazgeç',
    won: 'Kazanıldı', lost: 'Kaybedildi', draft: 'Taslak', approved: 'Onaylandı', pendingLabel: 'Onay bekliyor',
    freight: 'Nakliye', listPrice: 'Liste tutarı', discountValue: 'İndirim', remaining: 'Kalan marj'
  },
  EN: {
    brand: 'MARJ', tagline: 'QUOTE & PRICE APPROVAL', workspace: 'Demo workspace', reset: 'Reset demo',
    nav: { overview: 'Control centre', quotes: 'Quotes', policy: 'Approval policy' },
    realised: 'Realised margin', pending: 'Awaiting approval', erosion: 'Price erosion', winRate: 'Win rate',
    quote: 'Quote', customer: 'Customer', owner: 'Owner', list: 'List', offered: 'Amount', cost: 'Cost',
    margin: 'Margin', discount: 'Discount', level: 'Approval', status: 'Status', action: 'Action', age: 'Age',
    approve: 'Approve', reject: 'Reject', open: 'Open', back: 'Back to list', days: 'days',
    quotesTitle: 'Whose approval is each quote waiting on?',
    quotesLead: 'The approval tier comes from the margin left after freight, not from the discount percentage. A single line below its product floor holds the quote even when the basket looks healthy.',
    policyTitle: 'Approval thresholds', policyLead: 'Thresholds look at margin, not discount. On a low-margin product a 10% discount can fall below cost; on a high-margin one 25% is still healthy.',
    belowFloor: 'Below product floor', floor: 'Floor margin', bridge: 'Margin bridge',
    lines: 'Lines', product: 'Product', qty: 'Qty', unitPrice: 'Unit price', lineTotal: 'Total',
    approvalChain: 'Approval chain', noApproval: 'No approval yet', ledger: 'Activity', noRecords: 'No records',
    method: 'Method', winByDiscount: 'Does discounting win?', sample: 'sample',
    blocked: 'This quote cannot be approved', blockedWhy: 'Margin after freight is below 10%. The approval chain cannot run until the price is corrected.',
    approveTitle: 'Approve quote', approveNote: 'Approval note', save: 'Approve', cancel: 'Cancel',
    won: 'Won', lost: 'Lost', draft: 'Draft', approved: 'Approved', pendingLabel: 'Pending approval',
    freight: 'Freight', listPrice: 'List total', discountValue: 'Discount', remaining: 'Margin left'
  }
} as const

const icons = {
  overview: <path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />,
  quotes: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h6M9 16h4" /></>,
  policy: <><path d="M12 3 4 6v6c0 4.4 3.3 8.3 8 9 4.7-.7 8-4.6 8-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  alert: <><path d="M12 3 2.7 20h18.6z" /><path d="M12 9v5M12 18h.01" /></>,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>
} as const

const Icon = ({ name, size = 18 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icons[name]}
  </svg>
)

const NAV = ['overview', 'quotes', 'policy'] as const
type View = (typeof NAV)[number]

export function MarjApp({ initialPath = 'overview' }: { initialPath?: string }) {
  const [path, setPath] = useState(initialPath || 'overview')
  const [locale, setLocale] = usePref<Locale>('marj.locale', 'TR')
  const [state, setState] = useState<MarjState>(() => loadMarjState())
  const [notice, setNotice] = useState<{ text: string; undo?: MarjState } | null>(null)
  const [approveFor, setApproveFor] = useState<string | null>(null)
  const [approveNote, setApproveNote] = useState('')
  const [editLine, setEditLine] = useState<{ quoteId: string; lineId: string } | null>(null)
  const [linePrice, setLinePrice] = useState(0)

  const c = copy[locale]
  const tag = locale === 'TR' ? 'tr-TR' : 'en-US'
  const route = path.split('/').filter(Boolean)
  const view = (NAV.includes(route[0] as View) ? route[0] : 'overview') as View
  const today = todayISO()

  /* Para ve yüzde her iki dilde de kendi geleneğiyle yazılır:
     TR → ₺1.126.600, %18,5 · EN → ₺1,126,600, 18.5% */
  const money = (value: number, short = false) =>
    short && Math.abs(value) >= 1_000_000
      ? locale === 'TR'
        ? `${new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 1_000_000)} Mn ₺`
        : `₺${new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 1_000_000)}M`
      : new Intl.NumberFormat(tag, { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(value)
  const num = (value: number, digits = 0) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const pct = (value: number) => locale === 'TR' ? `%${num(value, 1)}` : `${num(value, 1)}%`
  /** Tam sayı yüzde: eşik ve taban değerleri */
  const pctInt = (value: number | string) => {
    const text = String(value)
    if (locale === 'TR') return `%${text}`
    return text.endsWith('+') ? `${text.slice(0, -1)}%+` : `${text}%`
  }
  /** Teklif yaşı: 0 gün yerine "bugün" */
  const ageLabel = (days: number) =>
    days <= 0 ? (locale === 'TR' ? 'bugün' : 'today') : `${days} ${days === 1 && locale === 'EN' ? 'day' : c.days}`

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 7000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const navigate = (next: string) => {
    setPath(next)
    history.pushState({}, '', `#/demo/marj/${next}`)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.mj-main')?.scrollTo({ top: 0 }))
  }

  const clone = (value: MarjState): MarjState => JSON.parse(JSON.stringify(value))

  const commit = (next: MarjState, message?: string, undoable = false) => {
    const previous = undoable ? state : undefined
    next.lastUpdated = new Date().toISOString()
    setState(next)
    saveMarjState(next)
    if (message) setNotice({ text: message, undo: previous })
  }

  const undo = () => {
    if (!notice?.undo) return
    const previous = notice.undo
    setState(previous)
    saveMarjState(previous)
    setNotice({ text: locale === 'TR' ? 'Karar geri alındı.' : 'Decision reverted.' })
  }

  /* ------------------------------------------------------------- işlemler */

  const approveQuote = (quoteId: string, note: string) => {
    const next = clone(state)
    const quote = quoteOf(next, quoteId)!
    const math = quoteMath(next, quote)
    if (!canApprove(math)) return
    quote.approvals.push({ level: math.level, by: 'Demo Kullanıcı', at: today, note })
    quote.status = 'approved'
    next.ledger.unshift({
      id: `lg-${Date.now()}`, quoteId, type: 'approval',
      title: locale === 'TR' ? `${levelLabel(math.level, locale)} onayı verildi` : `${levelLabel(math.level, locale)} approval granted`,
      detail: `${quote.number} · ${c.margin} ${pct(math.marginPercent)}${note ? ` · ${note}` : ''}`,
      occurredAt: today, actor: 'Demo Kullanıcı'
    })
    commit(next, locale === 'TR' ? `Teklif onaylandı. Marj ${pct(math.marginPercent)}.` : `Quote approved. Margin ${pct(math.marginPercent)}.`, true)
    setApproveFor(null)
  }

  const rejectQuote = (quoteId: string) => {
    const next = clone(state)
    const quote = quoteOf(next, quoteId)!
    quote.status = 'draft'
    next.ledger.unshift({
      id: `lg-${Date.now()}`, quoteId, type: 'blocked',
      title: locale === 'TR' ? 'Onay reddedildi' : 'Approval rejected',
      detail: locale === 'TR' ? 'Teklif fiyat düzeltmesi için taslağa döndü.' : 'Quote returned to draft for repricing.',
      occurredAt: today, actor: 'Demo Kullanıcı'
    })
    commit(next, locale === 'TR' ? 'Teklif taslağa döndürüldü.' : 'Quote returned to draft.', true)
  }

  /** Fiyat değişince onay kademesi yeniden hesaplanır */
  const saveLinePrice = (quoteId: string, lineId: string, price: number) => {
    const next = clone(state)
    const quote = quoteOf(next, quoteId)!
    const line = quote.lines.find(item => item.id === lineId)!
    line.offeredPrice = price
    const math = quoteMath(next, quote)
    if (quote.status === 'draft' || quote.status === 'pendingApproval') quote.status = 'pendingApproval'
    next.ledger.unshift({
      id: `lg-${Date.now()}`, quoteId, type: 'priced',
      title: locale === 'TR' ? 'Kalem fiyatı güncellendi' : 'Line price updated',
      detail: `${productOf(next, line.productId)?.code} · ${money(price)} · ${c.margin} ${pct(math.marginPercent)} · ${levelLabel(math.level, locale)}`,
      occurredAt: today, actor: 'Demo Kullanıcı'
    })
    commit(next, locale === 'TR'
      ? `Marj ${pct(math.marginPercent)}; onay kademesi: ${levelLabel(math.level, locale)}.`
      : `Margin ${pct(math.marginPercent)}; approval tier: ${levelLabel(math.level, locale)}.`, true)
    setEditLine(null)
  }

  /* ---------------------------------------------------------- hesaplamalar */

  const realised = realisedMargin(state)
  const erosion = priceErosion(state)
  const pending = pendingQuotes(state)
  const bands = useMemo(() => winRateByDiscount(state), [state])
  const closed = state.quotes.filter(quote => quote.status === 'won' || quote.status === 'lost')
  const overallWin = closed.length ? state.quotes.filter(quote => quote.status === 'won').length / closed.length : null
  const shownMargin = useCountUp(realised?.percent ?? 0)

  /** Tohum kayıtların İngilizce karşılığı varsa onu kullan; çalışma anında yazılanlar zaten dilde */
  const ledgerText = (entry: LedgerEntry) =>
    locale === 'EN' && entry.en ? { title: entry.en.title, detail: entry.en.detail ?? entry.detail } : { title: entry.title, detail: entry.detail }

  const statusLabel = (status: Quote['status']) =>
    status === 'won' ? c.won : status === 'lost' ? c.lost : status === 'draft' ? c.draft : status === 'approved' ? c.approved : c.pendingLabel

  /* --------------------------------------------------------------- ekranlar */

  const Kpi = ({ index, title, value, foot, tone = '' }: { index: number; title: string; value: React.ReactNode; foot: React.ReactNode; tone?: string }) => (
    <article className={`mj-kpi dk-rise ${tone}`} style={stagger(index)}>
      <span>{title}</span>
      <strong className="dk-num">{value}</strong>
      <small>{foot}</small>
    </article>
  )

  const renderOverview = () => {
    const maxRate = Math.max(...bands.map(band => band.rate ?? 0), 0.01)
    return (
      <>
        <header className="mj-head">
          <div>
            <span>{locale === 'TR' ? 'FİYAT KONTROLÜ' : 'PRICE CONTROL'}</span>
            <h1>{locale === 'TR' ? 'İndirim nereye gidiyor?' : 'Where does the discount go?'}</h1>
            <p>{locale === 'TR'
              ? 'Gerçekleşen marj, onay bekleyen tutar ve fiyat aşınması tek görünümde; her gösterge kapanmış tekliflerden hesaplanır.'
              : 'Realised margin, pending value and price erosion in one view; every figure is computed from closed quotes.'}</p>
          </div>
          <button className="mj-btn primary" onClick={() => navigate('quotes')}>
            {locale === 'TR' ? 'Onay kuyruğunu aç' : 'Open approval queue'} <Icon name="arrow" size={16} />
          </button>
        </header>

        <section className="mj-kpis">
          <Kpi index={0} title={c.realised} value={realised ? pct(shownMargin) : '—'}
            foot={realised ? `${realised.count} ${locale === 'TR' ? 'kazanılan teklif' : 'won quotes'} · ${money(realised.margin, true)}` : '—'} />
          <Kpi index={1} title={c.pending} value={money(pendingValue(state), true)}
            foot={`${pending.length} ${locale === 'TR' ? 'teklif' : 'quotes'}`} tone={pending.length ? 'warn' : ''} />
          <Kpi index={2} title={c.erosion} value={erosion === null ? '—' : pct(erosion)}
            foot={locale === 'TR' ? 'kazanılan işlerde liste fiyatından' : 'off list on won deals'} />
          <Kpi index={3} title={c.winRate} value={overallWin === null ? '—' : pct(overallWin * 100)}
            foot={`${closed.length} ${locale === 'TR' ? 'kapanmış teklif' : 'closed quotes'}`} />
        </section>

        <section className="mj-grid">
          <article className="mj-panel dk-rise" style={stagger(4)}>
            <header><h2>{c.winByDiscount}</h2><small>{locale === 'TR' ? 'indirim bandına göre' : 'by discount band'}</small></header>
            <div className="mj-bands">
              {bands.map((band, index) => (
                <div key={band.key} className="mj-band">
                  <span>{pctInt(band.key)}</span>
                  <i>
                    <u className="dk-meter" style={{ transform: `scaleX(${(band.rate ?? 0) / maxRate})`, transitionDelay: `${index * 80}ms` }} />
                  </i>
                  <b className="dk-num">{band.rate === null ? '—' : pct(band.rate * 100)}</b>
                  <em>{band.total} {c.sample}</em>
                </div>
              ))}
            </div>
            <footer className="mj-method">
              {c.method}: {locale === 'TR'
                ? 'kapanmış tekliflerde kazanılan / toplam. Örnek sayısı az olan bantta oran yanıltıcıdır, bu yüzden yanında yazılı.'
                : 'won / total among closed quotes. A band with few samples is misleading, so the sample count is shown beside it.'}
            </footer>
          </article>

          <aside className="mj-panel dk-rise" style={stagger(5)}>
            <header><h2>{c.pending}</h2><b>{pending.length}</b></header>
            {pending.length ? pending.map((quote, index) => {
              const math = quoteMath(state, quote)
              return (
                <button key={quote.id} className="mj-pending dk-row" style={stagger(index)} onClick={() => navigate(`quotes/${quote.id}`)}>
                  <div>
                    <strong title={quote.customer}>{quote.customer}</strong>
                    <small>{quote.number} · {quote.owner}</small>
                  </div>
                  <span className={`mj-level is-${math.level}`}>{levelLabel(math.level, locale)}</span>
                  <b className="dk-num">{money(math.offeredTotal)}</b>
                  <em className={`dk-num ${math.marginPercent < 18 ? 'bad' : ''}`}>{pct(math.marginPercent)}</em>
                </button>
              )
            }) : <Empty title={locale === 'TR' ? 'Onay bekleyen teklif yok' : 'No quotes awaiting approval'} />}
          </aside>

          <article className="mj-panel dk-rise" style={stagger(6)}>
            <header><h2>{c.ledger}</h2><small>{state.ledger.length}</small></header>
            <ol className="mj-ledger">
              {state.ledger.slice(0, 6).map((entry, index) => (
                <li key={entry.id} className={`is-${entry.type} dk-row`} style={stagger(index)}>
                  <b>{ledgerText(entry).title}</b>
                  <p>{ledgerText(entry).detail}</p>
                  <small title={entry.occurredAt}>{entry.actor} · {relativeTime(entry.occurredAt, tag)}</small>
                </li>
              ))}
              {!state.ledger.length && <Empty title={c.noRecords} />}
            </ol>
          </article>
        </section>
      </>
    )
  }

  const quoteRows = useMemo(() => state.quotes.map(quote => ({ quote, math: quoteMath(state, quote), age: daysBetween(quote.createdAt, today) })), [state, today])
  const quoteSort = useSort(quoteRows, {
    number: row => row.quote.number,
    customer: row => row.quote.customer,
    offered: row => row.math.offeredTotal,
    discount: row => row.math.discountPercent,
    margin: row => row.math.marginPercent,
    age: row => row.age,
    status: row => ({ pendingApproval: 4, draft: 3, approved: 2, won: 1, lost: 0 })[row.quote.status]
  }, { key: 'status', direction: 'desc' })

  const renderQuotes = () => {
    if (route[1]) {
      const quote = quoteOf(state, route[1])
      if (quote) return renderQuoteDetail(quote)
    }
    return (
      <>
        <header className="mj-head">
          <div>
            <span>{locale === 'TR' ? 'TEKLİFLER' : 'QUOTES'} / {state.quotes.length}</span>
            <h1>{c.quotesTitle}</h1>
            <p>{c.quotesLead}</p>
          </div>
        </header>
        <section className="mj-panel">
          <div className="mj-table-wrap">
            <table className="mj-table">
              <thead>
                <tr>
                  <SortHeader sortKey="number" sort={quoteSort.sort} onToggle={quoteSort.toggle}>{c.quote}</SortHeader>
                  <SortHeader sortKey="customer" sort={quoteSort.sort} onToggle={quoteSort.toggle}>{c.customer}</SortHeader>
                  <SortHeader sortKey="offered" sort={quoteSort.sort} onToggle={quoteSort.toggle} align="right">{c.offered}</SortHeader>
                  <SortHeader sortKey="discount" sort={quoteSort.sort} onToggle={quoteSort.toggle} align="right">{c.discount}</SortHeader>
                  <SortHeader sortKey="margin" sort={quoteSort.sort} onToggle={quoteSort.toggle} align="right">{c.margin}</SortHeader>
                  <th>{c.level}</th>
                  <SortHeader sortKey="status" sort={quoteSort.sort} onToggle={quoteSort.toggle}>{c.status}</SortHeader>
                  <th />
                </tr>
              </thead>
              <tbody>
                {quoteSort.sorted.map((row, index) => (
                  <tr key={row.quote.id} className="dk-row" style={stagger(index)}>
                    <td><b>{row.quote.number}</b><small>{ageLabel(row.age)}</small></td>
                    <td><span title={row.quote.customer}>{row.quote.customer}</span><small>{row.quote.owner}</small></td>
                    <td className="right dk-num"><b>{money(row.math.offeredTotal)}</b></td>
                    <td className="right dk-num">{pct(row.math.discountPercent)}</td>
                    <td className="right dk-num">
                      <b className={row.math.marginPercent < 10 ? 'bad' : row.math.marginPercent < 18 ? 'warn' : 'ok'}>{pct(row.math.marginPercent)}</b>
                      {row.math.belowFloorLines.length > 0 && <small className="bad" title={c.belowFloor}>{row.math.belowFloorLines.length} {locale === 'TR' ? 'kalem taban altı' : row.math.belowFloorLines.length === 1 ? 'line below floor' : 'lines below floor'}</small>}
                    </td>
                    <td><span className={`mj-level is-${row.math.level}`}>{levelLabel(row.math.level, locale)}</span></td>
                    <td><span className={`mj-state is-${row.quote.status}`}>{statusLabel(row.quote.status)}</span></td>
                    <td className="mj-actions">
                      <button className="mj-btn tiny primary" onClick={() => navigate(`quotes/${row.quote.id}`)}>{c.open}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="mj-method">
            {c.method}: {locale === 'TR'
              ? 'marj = (teklif − maliyet − nakliye) / teklif. Onay kademesi bu marjdan çıkar; indirim yüzdesi yalnızca bilgi olarak gösterilir.'
              : 'margin = (offered − cost − freight) / offered. The approval tier follows this margin; the discount percentage is shown for information only.'}
          </footer>
        </section>
      </>
    )
  }

  const renderQuoteDetail = (quote: Quote) => {
    const math = quoteMath(state, quote)
    const bridge = marginBridge(math)
    const bridgeMax = Math.max(...bridge.map(step => step.value), 1)
    const bridgeLabels: Record<string, string> = {
      list: c.listPrice, discount: c.discountValue, cost: c.cost, freight: c.freight, margin: c.remaining
    }
    const events = state.ledger.filter(entry => entry.quoteId === quote.id)
    const editing = editLine?.quoteId === quote.id ? math.lines.find(item => item.line.id === editLine.lineId) : null

    return (
      <>
        <header className="mj-head">
          <div>
            <span>{quote.number} · {quote.owner} · {ageLabel(daysBetween(quote.createdAt, today))}</span>
            <h1>{quote.customer}</h1>
            <p>{money(math.offeredTotal)} · {c.discount} {pct(math.discountPercent)} · {c.margin} <b className={math.marginPercent < 10 ? 'bad' : math.marginPercent < 18 ? 'warn' : 'ok'}>{pct(math.marginPercent)}</b></p>
          </div>
          <div className="mj-head-actions">
            <button className="mj-btn" onClick={() => navigate('quotes')}>{c.back}</button>
            {quote.status === 'pendingApproval' && (
              <>
                <button className="mj-btn" onClick={() => rejectQuote(quote.id)}>{c.reject}</button>
                <button className="mj-btn primary" disabled={!canApprove(math)} onClick={() => { setApproveNote(''); setApproveFor(quote.id) }}>
                  {canApprove(math) ? `${c.approve} · ${levelLabel(math.level, locale)}` : c.blocked}
                </button>
              </>
            )}
          </div>
        </header>

        {!canApprove(math) && (
          <p className="mj-rule is-bad dk-rise"><Icon name="alert" size={16} /><span><b>{c.blocked}.</b> {c.blockedWhy}</span></p>
        )}
        {canApprove(math) && math.belowFloorLines.length > 0 && (
          <p className="mj-rule is-warn dk-rise">
            <Icon name="alert" size={16} />
            <span>{locale === 'TR'
              ? `${math.belowFloorLines.length} kalem ürün tabanının altında. Sepet marjı ${pct(math.marginPercent)} olsa da onay bir üst kademeye çıkar: tek kalemin zararı kârlı kalemlerle gizlenmemeli.`
              : `${math.belowFloorLines.length} ${math.belowFloorLines.length === 1 ? 'line sits' : 'lines sit'} below the product floor. Even at ${pct(math.marginPercent)} basket margin the approval moves one tier up: one loss-making line should not hide behind profitable ones.`}</span>
          </p>
        )}

        <section className="mj-detail">
          <article className="mj-panel dk-rise" style={stagger(0)}>
            <header><h2>{c.lines}</h2><small>{math.lines.length}</small></header>
            <div className="mj-table-wrap">
              <table className="mj-table compact">
                <thead>
                  <tr><th>{c.product}</th><th className="right">{c.qty}</th><th className="right">{c.list}</th><th className="right">{c.unitPrice}</th><th className="right">{c.discount}</th><th className="right">{c.margin}</th><th /></tr>
                </thead>
                <tbody>
                  {math.lines.map((item, index) => (
                    <tr key={item.line.id} className={`dk-row${item.belowFloor ? ' is-below' : ''}`} style={stagger(index)}>
                      <td><b>{item.product.code}</b><small title={item.product.name}>{item.product.name}</small></td>
                      <td className="right dk-num">{num(item.line.quantity)}</td>
                      <td className="right dk-num">{money(item.product.listPrice)}</td>
                      <td className="right dk-num"><b>{money(item.line.offeredPrice)}</b></td>
                      <td className="right dk-num">{pct(item.discountPercent)}</td>
                      <td className="right dk-num">
                        <b className={item.belowFloor ? 'bad' : 'ok'}>{pct(item.marginPercent)}</b>
                        <small title={`${c.floor} ${pctInt(item.product.floorMargin)}`}>{c.floor} {pctInt(item.product.floorMargin)}</small>
                      </td>
                      <td className="mj-actions">
                        {(quote.status === 'draft' || quote.status === 'pendingApproval') && (
                          <button className="mj-btn tiny" onClick={() => { setLinePrice(item.line.offeredPrice); setEditLine({ quoteId: quote.id, lineId: item.line.id }) }}>
                            {locale === 'TR' ? 'Fiyat' : 'Price'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <aside className="mj-panel dk-rise" style={stagger(1)}>
            <header><h2>{c.bridge}</h2></header>
            <div className="mj-bridge">
              {bridge.map((step, index) => (
                <div key={step.key} className={`mj-bridge-row is-${step.key}`}>
                  <span>{bridgeLabels[step.key]}</span>
                  <i><u className="dk-meter" style={{ transform: `scaleX(${step.value / bridgeMax})`, transitionDelay: `${index * 70}ms` }} /></i>
                  <b className="dk-num">{step.sign < 0 ? '−' : ''}{money(step.value, true)}</b>
                </div>
              ))}
            </div>
            <footer className="mj-method">
              {c.method}: {locale === 'TR' ? 'liste tutarından indirim, maliyet ve nakliye düşülür; kalan marjdır.' : 'discount, cost and freight come off the list total; what remains is margin.'}
            </footer>
          </aside>

          <article className="mj-panel dk-rise" style={stagger(2)}>
            <header><h2>{c.approvalChain}</h2><small>{quote.approvals.length}</small></header>
            {quote.approvals.length ? (
              <ol className="mj-chain">
                {quote.approvals.map((approval, index) => (
                  <li key={index} className="dk-row" style={stagger(index)}>
                    <span className={`mj-level is-${approval.level}`}>{levelLabel(approval.level, locale)}</span>
                    <div><b>{approval.by}</b>{approval.note && <p>{approval.note}</p>}</div>
                    <small title={approval.at}>{relativeTime(approval.at, tag)}</small>
                  </li>
                ))}
              </ol>
            ) : <Empty title={c.noApproval} detail={locale === 'TR' ? 'Teklif henüz onay zincirinden geçmedi.' : 'The quote has not passed through the approval chain yet.'} />}
          </article>

          <aside className="mj-panel dk-rise" style={stagger(3)}>
            <header><h2>{c.ledger}</h2><small>{events.length}</small></header>
            <ol className="mj-ledger">
              {events.map((entry, index) => (
                <li key={entry.id} className={`is-${entry.type} dk-row`} style={stagger(index)}>
                  <b>{ledgerText(entry).title}</b>
                  <p>{ledgerText(entry).detail}</p>
                  <small title={entry.occurredAt}>{entry.actor} · {relativeTime(entry.occurredAt, tag)}</small>
                </li>
              ))}
              {!events.length && <Empty title={c.noRecords} />}
            </ol>
          </aside>
        </section>
      </>
    )
  }

  const breaches = useMemo(() => floorBreaches(state), [state])

  const renderPolicy = () => (
    <>
      <header className="mj-head">
        <div>
          <span>{locale === 'TR' ? 'FİYAT POLİTİKASI' : 'PRICING POLICY'}</span>
          <h1>{c.policyTitle}</h1>
          <p>{c.policyLead}</p>
        </div>
      </header>
      <section className="mj-grid">
        <article className="mj-panel dk-rise" style={stagger(0)}>
          <header><h2>{locale === 'TR' ? 'Onay kademeleri' : 'Approval tiers'}</h2><small>{locale === 'TR' ? 'nakliye dahil marja göre' : 'on margin after freight'}</small></header>
          <ol className="mj-tiers">
            {APPROVAL_TIERS.map((tier, index) => (
              <li key={tier.level} className={`is-${tier.level} dk-row`} style={stagger(index)}>
                <span className={`mj-level is-${tier.level}`}>{tier.label[locale]}</span>
                <b className="dk-num">{tier.min === -Infinity ? `< ${pctInt(10)}` : `≥ ${pctInt(tier.min)}`}</b>
                <p>
                  {tier.level === 'rep' ? (locale === 'TR' ? 'Temsilci kendi onaylar, teklif doğrudan çıkar.' : 'The rep approves; the quote goes straight out.')
                    : tier.level === 'manager' ? (locale === 'TR' ? 'Satış müdürü onayı gerekir.' : 'Sales manager approval is required.')
                      : tier.level === 'director' ? (locale === 'TR' ? 'Satış direktörü onayı gerekir.' : 'Sales director approval is required.')
                        : (locale === 'TR' ? 'Onay zinciri işletilemez; fiyat düzeltilmeli.' : 'The chain cannot run; the price must be corrected.')}
                </p>
              </li>
            ))}
          </ol>
          <footer className="mj-method">
            {c.method}: {locale === 'TR'
              ? 'ürün tabanının altında kalan tek bir kalem, sepet marjı temsilci sınırında olsa bile teklifi bir üst kademeye taşır.'
              : 'a single line below its product floor lifts the quote one tier, even when the basket margin sits inside the rep’s limit.'}
          </footer>
        </article>

        <aside className="mj-panel dk-rise" style={stagger(1)}>
          <header><h2>{locale === 'TR' ? 'Ürün tabanları' : 'Product floors'}</h2><small>{state.products.length}</small></header>
          <div className="mj-table-wrap">
            <table className="mj-table compact fit">
              <thead><tr><th>{c.product}</th><th className="right">{c.list}</th><th className="right">{c.floor}</th></tr></thead>
              <tbody>
                {state.products.map((product, index) => (
                  <tr key={product.id} className="dk-row" style={stagger(index)}>
                    <td><b>{product.code}</b><small title={product.name}>{product.name}</small></td>
                    <td className="right dk-num">{money(product.listPrice)}</td>
                    <td className="right dk-num"><b>{pctInt(product.floorMargin)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </aside>

        <aside className="mj-panel dk-rise" style={stagger(2)}>
          <header>
            <h2>{locale === 'TR' ? 'Taban altına düşen ürünler' : 'Products sold below floor'}</h2>
            <small>{locale === 'TR' ? 'tüm tekliflerdeki kalemler' : 'across all quote lines'}</small>
          </header>
          {breaches.length ? (
            <>
              <ul className="mj-breaches">
                {breaches.map((entry, index) => (
                  <li key={entry.product.id} className="dk-row" style={stagger(index)}>
                    <div>
                      <b>{entry.product.code}</b>
                      <small>{entry.product.name}</small>
                    </div>
                    <span className="mj-breach-count">
                      {entry.breaches}<em>/{entry.lines}</em>
                    </span>
                    <span className="mj-breach-worst">
                      <span>{locale === 'TR' ? 'en düşük' : 'lowest'} <b className="dk-num">{pct(entry.worst)}</b></span>
                      <i className="dk-num">{locale === 'TR' ? `taban ${pctInt(entry.product.floorMargin)}` : `floor ${pctInt(entry.product.floorMargin)}`}</i>
                    </span>
                  </li>
                ))}
              </ul>
              <footer className="mj-method">
                {c.method}: {locale === 'TR'
                  ? 'sürekli taban altında teklif edilen bir üründe sorun teklifte değil tabanın kendisinde olabilir.'
                  : 'when a product is repeatedly quoted below its floor, the floor itself may be the problem, not the quote.'}
              </footer>
            </>
          ) : (
            <Empty
              title={locale === 'TR' ? 'Taban ihlali yok' : 'No floor breaches'}
              detail={locale === 'TR' ? 'Hiçbir kalem ürün tabanının altında teklif edilmemiş.' : 'No line has been quoted below its product floor.'}
            />
          )}
        </aside>
      </section>
    </>
  )

  /* ------------------------------------------------------------ diyaloglar */

  const approveQuoteRow = approveFor ? quoteOf(state, approveFor) : null
  const approveMath = approveQuoteRow ? quoteMath(state, approveQuoteRow) : null
  const editingLine = editLine ? lineMath(state, quoteOf(state, editLine.quoteId)!.lines.find(item => item.id === editLine.lineId)!) : null

  const content = view === 'overview' ? renderOverview() : view === 'quotes' ? renderQuotes() : renderPolicy()

  return (
    <div className="mj-app dk">
      <header className="mj-topnav">
        <div className="mj-brand"><i>M</i><span><b>{c.brand}</b><small>{c.tagline}</small></span></div>
        <nav>
          {NAV.map(key => (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => navigate(key)}>
              <Icon name={key} size={16} />{c.nav[key]}
              {key === 'quotes' && pending.length > 0 && <i className="mj-badge">{pending.length}</i>}
            </button>
          ))}
        </nav>
        <div className="mj-topnav-tools">
          <span className="mj-workspace"><i />{c.workspace}</span>
          <button className="mj-lang" onClick={() => setLocale(locale === 'TR' ? 'EN' : 'TR')}><b>{locale}</b><span>{locale === 'TR' ? 'EN' : 'TR'}</span></button>
          <button className="mj-btn tiny" onClick={() => { setState(resetMarjState()); setNotice({ text: locale === 'TR' ? 'Demo verisi başlangıç durumuna getirildi.' : 'Demo data restored.' }) }}>
            <Icon name="reset" size={14} />{c.reset}
          </button>
        </div>
      </header>

      <main className="mj-main" key={view + (route[1] || '')}>
        <div className="dk-swap">{content}</div>
      </main>

      {notice && (
        <div className="mj-notice dk-rise" role="status">
          <Icon name="check" size={15} />
          <span>{notice.text}</span>
          {notice.undo && <button type="button" className="mj-undo" onClick={undo}>{locale === 'TR' ? 'Geri al' : 'Undo'}</button>}
        </div>
      )}

      {approveQuoteRow && approveMath && (
        <div className="mj-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setApproveFor(null) }}>
          <form className="mj-modal dk-pop" onSubmit={event => { event.preventDefault(); approveQuote(approveQuoteRow.id, approveNote) }}>
            <h2>{c.approveTitle}</h2>
            <p>{approveQuoteRow.number} · {approveQuoteRow.customer}</p>
            <dl className="mj-modal-facts">
              <div><dt>{c.offered}</dt><dd className="dk-num">{money(approveMath.offeredTotal)}</dd></div>
              <div><dt>{c.margin}</dt><dd className={`dk-num ${approveMath.marginPercent < 18 ? 'warn' : 'ok'}`}>{pct(approveMath.marginPercent)}</dd></div>
              <div><dt>{c.level}</dt><dd>{levelLabel(approveMath.level, locale)}</dd></div>
            </dl>
            <TextField label={c.approveNote} value={approveNote} onChange={setApproveNote} maxLength={140}
              placeholder={locale === 'TR' ? 'Neden bu fiyata onay veriliyor?' : 'Why is this price approved?'} autoFocus />
            <footer>
              <button type="button" className="mj-btn" onClick={() => setApproveFor(null)}>{c.cancel}</button>
              <button type="submit" className="mj-btn primary">{c.save}</button>
            </footer>
          </form>
        </div>
      )}

      {editLine && editingLine && (
        <div className="mj-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) setEditLine(null) }}>
          <form className="mj-modal dk-pop" onSubmit={event => { event.preventDefault(); saveLinePrice(editLine.quoteId, editLine.lineId, linePrice) }}>
            <h2>{editingLine.product.code}</h2>
            <p>{editingLine.product.name}</p>
            <NumberField
              label={c.unitPrice} value={linePrice} onChange={setLinePrice} prefix="₺" min={1} locale={tag} autoFocus
              hint={(() => {
                const margin = linePrice ? ((linePrice - editingLine.product.unitCost) / linePrice) * 100 : 0
                const below = margin < editingLine.product.floorMargin
                return <>{c.list}: <b>{money(editingLine.product.listPrice)}</b> · {c.margin} <b className={below ? 'bad' : 'ok'}>{pct(margin)}</b> · {c.floor} {pctInt(editingLine.product.floorMargin)}</>
              })()}
            />
            <footer>
              <button type="button" className="mj-btn" onClick={() => setEditLine(null)}>{c.cancel}</button>
              <button type="submit" className="mj-btn primary">{locale === 'TR' ? 'Kaydet' : 'Save'}</button>
            </footer>
          </form>
        </div>
      )}
    </div>
  )
}
