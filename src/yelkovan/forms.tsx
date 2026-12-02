import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { NumberField, Select, TextField } from '../demo-kit/ui'
import { estimateLoss, hoursBetween, parse, stamp } from './metrics'
import { Icon } from './panels'
import type { Copy } from './copy'
import type { Format } from './format'
import type { EventKind, FarmEvent, Locale, Turbine, WorkOrder } from './types'

/* ------------------------------------------------------------------- kabuk */

interface ModalProps {
  title: string
  sub?: React.ReactNode
  onClose: () => void
  onSubmit: () => void
  submitLabel: string
  cancelLabel: string
  children: React.ReactNode
  tone?: 'default' | 'warn'
  wide?: boolean
}

/** Modal katmanı: arka plana tıklayınca ve Esc ile kapanır; başlık diyaloga bağlıdır */
export function Modal({ title, sub, onClose, onSubmit, submitLabel, cancelLabel, children, tone = 'default', wide }: ModalProps) {
  const titleId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    // İlk alan odak alır: klavyeyle çalışan kullanıcı diyalog içinde başlar
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('input, textarea, [role="combobox"]')?.focus())
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="yk-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <form ref={formRef} className={`yk-modal dk-pop${wide ? ' is-wide' : ''}${tone === 'warn' ? ' is-warn' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}
        onSubmit={event => { event.preventDefault(); onSubmit() }}>
        <header className="yk-modal-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          <button type="button" className="yk-icon-btn" onClick={onClose} aria-label={cancelLabel}><Icon name="close" size={15} /></button>
        </header>
        <div className="yk-modal-body">{children}</div>
        <footer className="yk-modal-foot">
          <button type="button" className="yk-btn" onClick={onClose}>{cancelLabel}</button>
          <button type="submit" className="yk-btn primary">{submitLabel}</button>
        </footer>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ alanlar */

function DateTimeField({ label, value, onChange, max, error }: { label: string; value: string; onChange: (value: string) => void; max?: string; error?: string }) {
  const id = useId()
  return (
    <div className="dk-field">
      <label className="dk-field__label" htmlFor={id}>{label}</label>
      <div className={`dk-field__box is-date${error ? ' is-invalid' : ''}`}>
        <input id={id} className="dk-field__input" type="datetime-local" value={value} max={max} onChange={event => onChange(event.target.value)} aria-invalid={!!error} />
      </div>
      {error && <small className="dk-field__hint is-error">{error}</small>}
    </div>
  )
}

function TextArea({ label, value, onChange, placeholder, rows = 3, error, maxLength = 240 }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; rows?: number; error?: string; maxLength?: number }) {
  const id = useId()
  return (
    <div className="dk-field">
      <label className="dk-field__label" htmlFor={id}>{label}</label>
      <div className={`dk-field__box is-area${error ? ' is-invalid' : ''}`}>
        <textarea id={id} className="dk-field__input" rows={rows} value={value} maxLength={maxLength} placeholder={placeholder} onChange={event => onChange(event.target.value)} aria-invalid={!!error} />
      </div>
      {error && <small className="dk-field__hint is-error">{error}</small>}
    </div>
  )
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <label className="yk-check">
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <i aria-hidden="true"><Icon name="check" size={12} /></i>
      <span>{label}</span>
    </label>
  )
}

const Facts = ({ items }: { items: { label: string; value: React.ReactNode; tone?: 'ok' | 'bad' }[] }) => (
  <dl className="yk-facts">
    {items.map(item => <div key={item.label}><dt>{item.label}</dt><dd className={item.tone ?? ''}>{item.value}</dd></div>)}
  </dl>
)

const Hint = ({ children, tone = 'info' }: { children: React.ReactNode; tone?: 'info' | 'warn' }) => (
  <p className={`yk-hint is-${tone}`}>{tone === 'warn' ? <Icon name="alert" size={14} /> : <Icon name="check" size={14} />}<span>{children}</span></p>
)

/* -------------------------------------------------------------- olay formu */

export interface EventPayload {
  kind: EventKind
  turbineId: string
  startAt: string
  open: boolean
  hours: number
  title: string
  detail: string
  energyLoss: number
  manualLoss: boolean
  curtailPercent: number
}

const defaultTitles: Record<Locale, Record<EventKind, string>> = {
  TR: { curtailment: 'Şebeke kısıtı', fault: 'Arıza durması', maintenance: 'Planlı bakım', resume: 'Türbin devreye alındı' },
  EN: { curtailment: 'Grid curtailment', fault: 'Fault stop', maintenance: 'Scheduled maintenance', resume: 'Turbine returned to service' }
}

interface EventFormProps {
  locale: Locale
  c: Copy
  f: Format
  turbines: Turbine[]
  capacity: number
  initial?: FarmEvent
  defaultTurbineId?: string
  onSave: (payload: EventPayload) => void
  onClose: () => void
}

export function EventForm({ locale, c, f, turbines, capacity, initial, defaultTurbineId, onSave, onClose }: EventFormProps) {
  const now = useMemo(() => stamp(), [])
  const [kind, setKind] = useState<EventKind>(initial?.kind ?? 'fault')
  const [turbineId, setTurbineId] = useState(initial?.turbineId ?? defaultTurbineId ?? turbines[0]?.id ?? '')
  const [startAt, setStartAt] = useState(initial?.startAt ?? stamp(new Date(Date.now() - 3_600_000)))
  const [open, setOpen] = useState(initial ? initial.status === 'open' : true)
  const [hours, setHours] = useState(() => (initial?.endAt ? Math.max(1, Math.round(hoursBetween(initial.startAt, initial.endAt))) : 2))
  const [title, setTitle] = useState(initial?.title ?? defaultTitles[locale][kind])
  const [titleTouched, setTitleTouched] = useState(!!initial)
  const [detail, setDetail] = useState(initial?.detail ?? '')
  const [curtailPercent, setCurtailPercent] = useState(() => turbines.find(item => item.id === turbineId)?.curtailPercent ?? 45)
  const [manualLoss, setManualLoss] = useState(initial?.manualLoss ?? false)
  const [loss, setLoss] = useState(initial?.energyLoss ?? 0)
  const [tried, setTried] = useState(false)

  const turbine = turbines.find(item => item.id === turbineId) ?? turbines[0]
  const effectiveHours = kind === 'resume' ? 0 : open ? Math.max(0, hoursBetween(startAt, Date.now())) : hours
  const autoLoss = estimateLoss(turbine, kind, effectiveHours, capacity, kind === 'curtailment' ? (curtailPercent >= 100 ? 45 : curtailPercent) : 100)

  // Otomatik kayıp: kullanıcı elle düzeltmedikçe her girdi değişiminde yeniden hesaplanır
  useEffect(() => { if (!manualLoss) setLoss(autoLoss) }, [autoLoss, manualLoss])
  useEffect(() => { if (!titleTouched) setTitle(defaultTitles[locale][kind]) }, [kind, locale, titleTouched])
  useEffect(() => { if (kind === 'resume') setOpen(false) }, [kind])

  const errors = {
    title: !title.trim() ? c.f.required : '',
    startAt: !startAt ? c.f.required : parse(startAt) > Date.now() + 60_000 ? c.f.futureStart : '',
    hours: !open && kind !== 'resume' && hours < 1 ? c.f.minDuration : ''
  }
  const invalid = Object.values(errors).some(Boolean)

  const kindOptions = (['fault', 'curtailment', 'maintenance', 'resume'] as EventKind[]).map(value => ({ value, label: c.kind[value] }))
  const turbineOptions = turbines.map(item => ({ value: item.id, label: item.code, hint: c.status[item.status] }))

  return (
    <Modal title={initial ? c.f.editEvent : c.f.newEvent} sub={`${turbine.code} · ${f.mw(turbine.rated)} ${c.rated}`} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={initial ? c.f.save : c.f.add}
      onSubmit={() => {
        setTried(true)
        if (invalid) return
        onSave({ kind, turbineId, startAt, open: kind === 'resume' ? false : open, hours: kind === 'resume' ? 0 : hours, title: title.trim(), detail: detail.trim(), energyLoss: Math.max(0, loss), manualLoss, curtailPercent })
      }}>
      <div className="yk-form-grid">
        <Select label={c.f.kind} value={kind} options={kindOptions} onChange={value => setKind(value as EventKind)} />
        <Select label={c.f.turbine} value={turbineId} options={turbineOptions} onChange={setTurbineId} />
        <DateTimeField label={c.f.startAt} value={startAt} onChange={setStartAt} max={now} error={tried ? errors.startAt : ''} />
        {kind !== 'resume' && (
          open
            ? <div className="dk-field"><span className="dk-field__label">{c.f.duration}</span><div className="dk-field__box is-static"><span>{f.hours(effectiveHours)} · {c.ongoing}</span></div></div>
            : <NumberField label={c.f.duration} value={hours} onChange={setHours} min={1} max={240} suffix={c.hoursShort} locale={f.tag} hint={tried && errors.hours ? <span className="is-error">{errors.hours}</span> : undefined} />
        )}
      </div>
      {kind !== 'resume' && <Check checked={open} onChange={setOpen} label={c.f.stillOpen} />}
      {kind === 'curtailment' && (
        <NumberField label={c.f.curtailShare} value={curtailPercent >= 100 ? 45 : curtailPercent} onChange={setCurtailPercent} min={0} max={95} suffix="%" locale={f.tag} />
      )}
      <TextField label={c.colEvent} value={title} onChange={value => { setTitle(value); setTitleTouched(true) }} maxLength={80} required />
      {tried && errors.title && <small className="dk-field__hint is-error yk-pull-up">{errors.title}</small>}
      <TextArea label={c.f.description} value={detail} onChange={setDetail} placeholder={c.f.descriptionPh} />
      {kind !== 'resume' && (
        <div className="yk-loss-row">
          <NumberField label={c.f.loss} value={loss} onChange={value => { setLoss(value); setManualLoss(true) }} min={0} suffix="kWh" locale={f.tag}
            hint={manualLoss ? <>{c.f.lossManual} · <button type="button" className="yk-link" onClick={() => setManualLoss(false)}>{f.kwh(autoLoss)}</button></> : c.f.lossAuto} />
        </div>
      )}
    </Modal>
  )
}

/* --------------------------------------------------------------- olayı kapat */

export function CloseEventForm({ c, f, event, turbine, capacity, onSave, onClose }: { c: Copy; f: Format; event: FarmEvent; turbine: Turbine; capacity: number; onSave: (note: string, loss: number) => void; onClose: () => void }) {
  const hours = Math.max(0, hoursBetween(event.startAt, Date.now()))
  const suggested = event.manualLoss ? event.energyLoss : estimateLoss(turbine, event.kind, hours, capacity)
  const [note, setNote] = useState('')
  const [loss, setLoss] = useState(suggested)
  const [tried, setTried] = useState(false)
  return (
    <Modal title={c.f.closeEvent} sub={`${turbine.code} · ${event.title}`} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.close}
      onSubmit={() => { setTried(true); if (!note.trim()) return; onSave(note.trim(), loss) }}>
      <Facts items={[{ label: c.colTime, value: f.when(event.startAt) }, { label: c.colDuration, value: f.hours(hours) }, { label: c.colKind, value: c.kind[event.kind] }]} />
      <NumberField label={c.f.loss} value={loss} onChange={setLoss} min={0} suffix="kWh" locale={f.tag} hint={c.f.closeHint} />
      <TextArea label={c.f.closeNote} value={note} onChange={setNote} placeholder={c.f.closeNotePh} error={tried && !note.trim() ? c.f.required : ''} />
    </Modal>
  )
}

/* ------------------------------------------------------------- bakım planla */

export interface PlanPayload { turbineId: string; date: string; team: string; task: string }

export function PlanForm({ c, f, turbines, defaultTurbineId, today, onSave, onClose }: { c: Copy; f: Format; turbines: Turbine[]; defaultTurbineId?: string; today: string; onSave: (payload: PlanPayload) => void; onClose: () => void }) {
  const teams = ['Bakım ekibi A', 'Bakım ekibi B', 'Dış servis']
  const [turbineId, setTurbineId] = useState(defaultTurbineId ?? turbines[0]?.id ?? '')
  const [date, setDate] = useState(today)
  const [team, setTeam] = useState(teams[0])
  const [task, setTask] = useState('')
  const [tried, setTried] = useState(false)
  const turbine = turbines.find(item => item.id === turbineId)
  return (
    <Modal title={c.f.planTitle} sub={turbine ? `${turbine.code} · ${c.status[turbine.status]}` : undefined} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.f.save}
      onSubmit={() => { setTried(true); if (!task.trim() || !date) return; onSave({ turbineId, date, team, task: task.trim() }) }}>
      <div className="yk-form-grid">
        <Select label={c.f.turbine} value={turbineId} options={turbines.map(item => ({ value: item.id, label: item.code, hint: c.status[item.status] }))} onChange={setTurbineId} />
        <TextField label={c.f.date} type="date" value={date} min={today} onChange={setDate} required />
        <Select label={c.f.team} value={team} options={teams.map(item => ({ value: item, label: item }))} onChange={setTeam} />
      </div>
      <TextArea label={c.f.task} value={task} onChange={setTask} placeholder={c.f.taskPh} error={tried && !task.trim() ? c.f.required : ''} />
      <Hint tone={date === today ? 'warn' : 'info'}>{c.f.planHint}{date === today ? '' : ` ${f.dayLong(date)}.`}</Hint>
    </Modal>
  )
}

/* ------------------------------------------------------------------ kısıt */

export function CurtailForm({ c, f, turbine, onSave, onClose }: { c: Copy; f: Format; turbine: Turbine; onSave: (percent: number, reason: string) => void; onClose: () => void }) {
  const [percent, setPercent] = useState(turbine.curtailPercent >= 100 ? 50 : turbine.curtailPercent)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title={c.f.curtailTitle} sub={`${turbine.code} · ${f.mw(turbine.rated)} ${c.rated}`} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.applyCurtail}
      onSubmit={() => { setTried(true); if (!reason.trim()) return; onSave(percent, reason.trim()) }}>
      <NumberField label={c.f.curtailShare} value={percent} onChange={setPercent} min={5} max={95} suffix="%" locale={f.tag}
        hint={<>{c.power}: <b>{f.mw(turbine.rated * (percent / 100))}</b></>} />
      <TextArea label={c.f.reason} value={reason} onChange={setReason} placeholder={c.f.reasonPh} rows={2} error={tried && !reason.trim() ? c.f.required : ''} />
      <Hint>{c.f.curtailHint}</Hint>
    </Modal>
  )
}

/* --------------------------------------------------------------- devreye al */

export function CommissionForm({ c, f, turbine, onSave, onClose }: { c: Copy; f: Format; turbine: Turbine; onSave: (reason: string) => void; onClose: () => void }) {
  const gearboxBad = turbine.gearboxTemp > turbine.thresholds.gearboxTemp
  const vibrationBad = turbine.vibration > turbine.thresholds.vibration
  const outside = gearboxBad || vibrationBad
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title={c.f.commissionTitle} sub={turbine.code} tone={outside ? 'warn' : 'default'} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.commission}
      onSubmit={() => { setTried(true); if (outside && !reason.trim()) return; onSave(reason.trim()) }}>
      <Facts items={[
        { label: c.gearbox, value: <>{f.n(turbine.gearboxTemp)} °C <small>/ {f.n(turbine.thresholds.gearboxTemp, 0)}</small></>, tone: gearboxBad ? 'bad' : 'ok' },
        { label: c.vibration, value: <>{f.n(turbine.vibration)} mm/s <small>/ {f.n(turbine.thresholds.vibration, 0)}</small></>, tone: vibrationBad ? 'bad' : 'ok' }
      ]} />
      <Hint tone={outside ? 'warn' : 'info'}>{outside ? c.f.commissionWarn : c.f.commissionOk}</Hint>
      {outside && <TextArea label={c.f.override} value={reason} onChange={setReason} placeholder={c.f.overridePh} rows={2} error={tried && !reason.trim() ? c.f.required : ''} />}
    </Modal>
  )
}

/* --------------------------------------------------------------------- not */

export function NoteForm({ c, turbine, onSave, onClose }: { c: Copy; turbine: Turbine; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal title={c.f.noteTitle} sub={turbine.code} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.f.add}
      onSubmit={() => { setTried(true); if (!text.trim()) return; onSave(text.trim()) }}>
      <TextArea label={c.notes} value={text} onChange={setText} placeholder={c.f.notePh} rows={4} error={tried && !text.trim() ? c.f.required : ''} />
    </Modal>
  )
}

/* ---------------------------------------------------------------- eşikler */

export function ThresholdForm({ c, f, turbine, onSave, onClose }: { c: Copy; f: Format; turbine: Turbine; onSave: (gearboxTemp: number, vibration: number) => void; onClose: () => void }) {
  const [gearbox, setGearbox] = useState(turbine.thresholds.gearboxTemp)
  const [vibration, setVibration] = useState(turbine.thresholds.vibration)
  return (
    <Modal title={c.f.thresholdTitle} sub={turbine.code} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.f.save} onSubmit={() => onSave(gearbox, vibration)}>
      <div className="yk-form-grid">
        <NumberField label={c.gearbox} value={gearbox} onChange={setGearbox} min={60} max={110} suffix="°C" locale={f.tag} hint={<>{c.operating}: {f.n(turbine.gearboxTemp)} °C</>} />
        <NumberField label={c.vibration} value={vibration} onChange={setVibration} min={2} max={15} suffix="mm/s" locale={f.tag} hint={<>{c.operating}: {f.n(turbine.vibration)} mm/s</>} />
      </div>
      <Hint>{c.f.thresholdHint}</Hint>
    </Modal>
  )
}

/* ------------------------------------------------------------ iş emri kapat */

export interface CompletePayload { hours: number; parts: string; note: string }

export function CompleteOrderForm({ c, f, order, turbine, onSave, onClose }: { c: Copy; f: Format; order: WorkOrder; turbine: Turbine; onSave: (payload: CompletePayload) => void; onClose: () => void }) {
  const elapsed = order.startedAt ? Math.max(1, Math.round(hoursBetween(order.startedAt, Date.now()))) : 4
  const [hours, setHours] = useState(elapsed)
  const [parts, setParts] = useState('')
  const [note, setNote] = useState('')
  return (
    <Modal title={c.f.completeTitle} sub={`${order.code} · ${turbine.code}`} onClose={onClose} cancelLabel={c.f.cancel} submitLabel={c.complete}
      onSubmit={() => onSave({ hours: Math.max(1, hours), parts: parts.trim(), note: note.trim() })}>
      <Facts items={[{ label: c.colTeam, value: order.team }, { label: c.colDate, value: f.dayLong(order.plannedDate) }, { label: c.colStatus, value: c.orderStatus[order.status] }]} />
      <NumberField label={c.f.hours} value={hours} onChange={setHours} min={1} max={120} suffix={c.hoursShort} locale={f.tag} />
      <TextField label={c.parts} value={parts} onChange={setParts} placeholder={c.f.partsPh} maxLength={80} />
      <TextArea label={c.f.closeNote} value={note} onChange={setNote} placeholder={c.f.notePh2} rows={2} />
      <Hint>{c.f.completeHint}</Hint>
    </Modal>
  )
}
