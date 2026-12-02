import React, { useEffect, useId, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { NumberField, Select, TextField } from '../demo-kit/ui'
import { copy, fmt } from './copy'
import { AIRCRAFT_TYPES, aircraftNames, defaultCrew, defaultDuration, reasonLabels, reasonOrder, serviceLabels, serviceOrder, templates } from './data'
import { occupancy, parseLocal, scheduleOf, timePart, wouldCycle } from './metrics'
import type { AircraftType, DelayReason, DelayRecord, Flight, KalkisState, Locale, ServiceKind, ServiceTask } from './types'

/* ------------------------------------------------------------- yardımcılar */

const localeTag = (locale: Locale) => (locale === 'TR' ? 'tr-TR' : 'en-GB')

export const fmtClock = (ms: number, locale: Locale) =>
  new Intl.DateTimeFormat(localeTag(locale), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms))

/** 'HH:mm' + gün → ms; STD park saatinden küçükse ertesi güne sarar */
const timeToMs = (day: string, time: string, notBefore?: number) => {
  let ms = parseLocal(`${day}T${time}`)
  if (notBefore !== undefined && ms < notBefore) ms += 86_400_000
  return ms
}

function Modal({ title, lead, onClose, onSubmit, children, footer, wide }: {
  title: string; lead?: React.ReactNode; onClose: () => void; onSubmit: () => void; children: React.ReactNode; footer: React.ReactNode; wide?: boolean
}) {
  const titleId = useId()
  /* Esc diyaloğu kapatır; kabuğun "demoyu kapat" kısayoluna ulaşmasın diye
     yakalama evresinde durdurulur */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  /* Kabuk yüzeyinde dönüşüm (transform) olduğu için fixed katman sayfayla
     kayıyordu; diyalog body'ye taşınır, palet .kl-scope ile gelir. */
  return createPortal((
    <div className="kl-scope dk">
      <div className="kl-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
        <form className={`kl-modal dk-pop${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}
          onSubmit={event => { event.preventDefault(); onSubmit() }}>
          <h2 id={titleId}>{title}</h2>
          {lead && <p className="kl-modal-lead">{lead}</p>}
          <div className="kl-modal-body">{children}</div>
          <footer>{footer}</footer>
        </form>
      </div>
    </div>
  ), document.body)
}

/** Saat alanı: demo-kit'te yok; aynı görünümle yerel saat girişi */
function TimeField({ label, value, onChange, hint }: { label: string; value: string; onChange: (value: string) => void; hint?: React.ReactNode }) {
  const id = useId()
  return (
    <div className="dk-field">
      <label className="dk-field__label" htmlFor={id}>{label}</label>
      <div className="dk-field__box is-date">
        <input id={id} className="dk-field__input" type="time" value={value} step={60} required onChange={event => onChange(event.target.value)} />
      </div>
      {hint && <small className="dk-field__hint">{hint}</small>}
    </div>
  )
}

const ErrorLine = ({ text }: { text: string }) => <p className="kl-form-error" role="alert">{text}</p>

/* ------------------------------------------------------------ uçuş formu */

export interface FlightForm {
  flightNo: string
  aircraft: AircraftType
  route: string
  standId: string
  /** 'YYYY-MM-DDTHH:mm' */
  onBlocks: string
  plannedGround: number
  crewId: string
}

export function FlightModal({ locale, state, nowMs, initial, presetStandId, onClose, onSave }: {
  locale: Locale; state: KalkisState; nowMs: number; initial?: Flight; presetStandId?: string; onClose: () => void; onSave: (form: FlightForm) => void
}) {
  const c = copy[locale]
  const occupied = occupancy(state)
  const [flightNo, setFlightNo] = useState(initial?.flightNo ?? '')
  const [aircraft, setAircraft] = useState<AircraftType>(initial?.aircraft ?? 'A320')
  const [route, setRoute] = useState(initial?.route ?? '')
  const [standId, setStandId] = useState(initial?.standId ?? presetStandId ?? state.stands.find(stand => !occupied.has(stand.id))?.id ?? state.stands[0].id)
  const [onBlocks, setOnBlocks] = useState(() => (initial ? timePart(initial.onBlocks) : fmtClock(nowMs, 'EN')))
  const [std, setStd] = useState(() => initial
    ? fmtClock(parseLocal(initial.onBlocks) + initial.plannedGround * 60_000, 'EN')
    : fmtClock(nowMs + templates.A320.ground * 60_000, 'EN'))
  const [stdTouched, setStdTouched] = useState(!!initial)
  const [crewId, setCrewId] = useState(initial?.crewId ?? 'cr-gh-a')
  const [error, setError] = useState('')

  const day = initial ? initial.onBlocks.slice(0, 10) : state.day
  const onBlocksMs = timeToMs(day, onBlocks || '00:00')
  const stdMs = timeToMs(day, std || '00:00', onBlocksMs)
  const ground = Math.round((stdMs - onBlocksMs) / 60_000)

  const pickType = (next: string) => {
    const type = next as AircraftType
    setAircraft(type)
    if (!stdTouched) setStd(fmtClock(onBlocksMs + templates[type].ground * 60_000, 'EN'))
  }
  const pickOnBlocks = (next: string) => {
    setOnBlocks(next)
    if (!stdTouched && next) setStd(fmtClock(timeToMs(day, next) + templates[aircraft].ground * 60_000, 'EN'))
  }

  const submit = () => {
    const no = flightNo.trim().toLocaleUpperCase('en-US').replace(/\s+/g, ' ')
    if (!/^[A-Z0-9]{2,3}\s?\d{1,4}$/.test(no)) return setError(c.errFlightNo)
    if (route.trim().length < 3) return setError(c.errRoute)
    const holder = occupied.get(standId)
    if (holder && holder.id !== initial?.id) return setError(c.errStand)
    if (ground < 15) return setError(c.errStd)
    onSave({ flightNo: no, aircraft, route: route.trim(), standId, onBlocks: `${day}T${onBlocks}`, plannedGround: ground, crewId })
  }

  const standOptions = state.stands.map(stand => {
    const holder = occupied.get(stand.id)
    const taken = !!holder && holder.id !== initial?.id
    return { value: stand.id, label: stand.code, hint: taken ? `${holder!.flightNo} · ${c.occupied}` : undefined, disabled: taken }
  })

  return (
    <Modal title={initial ? c.fEdit : c.fAdd} onClose={onClose} onSubmit={submit} wide
      lead={initial ? undefined : fmt(c.templateHint, { type: aircraft, n: templates[aircraft].ground })}
      footer={<>
        <button type="button" className="kl-btn" onClick={onClose}>{c.cancel}</button>
        <button type="submit" className="kl-btn primary">{initial ? c.save : c.add}</button>
      </>}>
      <div className="kl-form-grid">
        <TextField label={c.flightNo} value={flightNo} onChange={setFlightNo} placeholder="DM1 2340" maxLength={8} autoFocus required />
        <Select label={c.aircraftType} value={aircraft} onChange={pickType} placeholder={c.select}
          options={AIRCRAFT_TYPES.map(type => ({ value: type, label: type, hint: aircraftNames[type] }))} />
        <TextField label={c.route} value={route} onChange={setRoute} placeholder="IST → ADB → IST" maxLength={24} required />
        <Select label={c.standField} value={standId} onChange={setStandId} options={standOptions} placeholder={c.select} />
        <TimeField label={c.onBlocksField} value={onBlocks} onChange={pickOnBlocks} />
        <TimeField label={c.stdField} value={std} onChange={value => { setStd(value); setStdTouched(true) }}
          hint={<span className={ground < 15 ? 'is-bad' : ''}>{fmt(c.groundHint, { n: Number.isFinite(ground) ? ground : 0 })}</span>} />
        <Select label={c.crewField} value={crewId} onChange={setCrewId} placeholder={c.select} className="is-span"
          options={state.crews.filter(crew => crew.id.startsWith('cr-gh') || crew.id.startsWith('cr-rp')).map(crew => ({ value: crew.id, label: crew.name[locale] }))} />
      </div>
      {error && <ErrorLine text={error} />}
    </Modal>
  )
}

/* ------------------------------------------------------------ görev formu */

export interface TaskForm {
  kind: ServiceKind
  name: string
  duration: number
  dependsOn: string[]
  offset: number
  crewId: string
}

export function TaskModal({ locale, state, flight, initial, onClose, onSave }: {
  locale: Locale; state: KalkisState; flight: Flight; initial?: ServiceTask; onClose: () => void; onSave: (form: TaskForm) => void
}) {
  const c = copy[locale]
  const tag = localeTag(locale)
  const present = new Set(flight.tasks.map(task => task.kind))
  const kinds = serviceOrder.filter(kind => kind === 'custom' || kind === initial?.kind || !present.has(kind))
  const [kind, setKind] = useState<ServiceKind>(initial?.kind ?? kinds.find(item => item !== 'custom') ?? 'custom')
  const [name, setName] = useState(initial ? initial.label[locale] : serviceLabels[kind][locale])
  const [duration, setDuration] = useState(initial?.duration ?? defaultDuration[kind])
  const [dependsOn, setDependsOn] = useState<string[]>(initial?.dependsOn ?? [])
  const [offset, setOffset] = useState(initial?.offset ?? 0)
  const [crewId, setCrewId] = useState(initial?.crewId ?? defaultCrew[kind])
  const [error, setError] = useState('')

  const pickKind = (next: string) => {
    const value = next as ServiceKind
    setKind(value)
    if (!initial) {
      setName(serviceLabels[value][locale])
      setDuration(defaultDuration[value])
      setCrewId(defaultCrew[value])
      // Buzlanma önleme kapı kapanınca başlar: biniş ve kargoyu bekler
      if (value === 'deice') setDependsOn(flight.tasks.filter(task => task.kind === 'board' || task.kind === 'cargo').map(task => task.id))
    }
  }

  const toggleDep = (id: string) => setDependsOn(list => (list.includes(id) ? list.filter(item => item !== id) : [...list, id]))

  const submit = () => {
    if (!name.trim()) return setError(c.errName)
    onSave({ kind, name: name.trim(), duration, dependsOn, offset, crewId })
  }

  const others = flight.tasks.filter(task => task.id !== initial?.id)

  return (
    <Modal title={initial ? c.kEdit : c.kAdd} lead={`${flight.flightNo} · ${flight.aircraft}`} onClose={onClose} onSubmit={submit} wide
      footer={<>
        <button type="button" className="kl-btn" onClick={onClose}>{c.cancel}</button>
        <button type="submit" className="kl-btn primary">{initial ? c.save : c.add}</button>
      </>}>
      <div className="kl-form-grid">
        <Select label={c.kind} value={kind} onChange={pickKind} placeholder={c.select} disabled={!!initial}
          options={kinds.map(item => ({ value: item, label: serviceLabels[item][locale] }))} />
        <TextField label={c.taskName} value={name} onChange={setName} maxLength={40} required autoFocus />
        <NumberField label={c.duration} value={duration} onChange={setDuration} suffix={c.min} min={1} max={180} locale={tag} />
        <Select label={c.crewField} value={crewId} onChange={setCrewId} placeholder={c.select}
          options={state.crews.map(crew => ({ value: crew.id, label: crew.name[locale] }))} />
        <fieldset className="kl-deps is-span">
          <legend className="dk-field__label">{c.dependsOn}</legend>
          <div className="kl-chips">
            {others.map(task => {
              const cyclic = !!initial && wouldCycle(flight.tasks, initial.id, task.id)
              const checked = dependsOn.includes(task.id)
              return (
                <label key={task.id} className={`kl-chip-check${checked ? ' is-on' : ''}${cyclic ? ' is-off' : ''}`}>
                  <input type="checkbox" checked={checked} disabled={cyclic} onChange={() => toggleDep(task.id)} />
                  <span>{task.label[locale]}</span>
                  {cyclic && <small>{c.cycle}</small>}
                </label>
              )
            })}
          </div>
        </fieldset>
        {dependsOn.length === 0 && (
          <NumberField label={c.offset} value={offset} onChange={setOffset} suffix={c.min} min={0} max={240} locale={tag} hint={c.noDeps} />
        )}
      </div>
      {error && <ErrorLine text={error} />}
    </Modal>
  )
}

/* ---------------------------------------------------------- gecikme formu */

export interface DelayForm {
  taskId: string
  minutes: number
  reason: DelayReason
  note: string
}

export function DelayModal({ locale, flight, delays, nowMs, initial, presetTaskId, onClose, onSave }: {
  locale: Locale; flight: Flight; delays: DelayRecord[]; nowMs: number; initial?: DelayRecord; presetTaskId?: string; onClose: () => void; onSave: (form: DelayForm) => void
}) {
  const c = copy[locale]
  const tag = localeTag(locale)
  const [taskId, setTaskId] = useState(initial?.taskId ?? presetTaskId ?? flight.tasks[0]?.id ?? '')
  const [minutes, setMinutes] = useState(initial?.minutes ?? 5)
  const [reason, setReason] = useState<DelayReason>(initial?.reason ?? 'equipment')
  const [note, setNote] = useState(initial?.note[locale] ?? '')
  const [error, setError] = useState('')

  /* Kayıt girilmeden önce etkisi görünür: zincir hesaplanıp tahmin karşılaştırılır */
  const preview = useMemo(() => {
    const base = delays.filter(item => item.id !== initial?.id)
    const before = scheduleOf(flight, base, nowMs).forecastDepMs
    const draft: DelayRecord = { id: '__draft', flightId: flight.id, taskId, minutes, reason, note: { TR: '', EN: '' }, recordedAt: '', by: 'coordinator' }
    const after = scheduleOf(flight, [...base, draft], nowMs).forecastDepMs
    return { before, after }
  }, [delays, initial?.id, flight, nowMs, taskId, minutes, reason])

  const submit = () => {
    if (minutes < 1) return setError(c.errMinutes)
    onSave({ taskId, minutes, reason, note: note.trim() })
  }

  return (
    <Modal title={initial ? c.gEdit : c.gAdd} lead={`${flight.flightNo} · ${flight.aircraft} · ${flight.route}`} onClose={onClose} onSubmit={submit}
      footer={<>
        <button type="button" className="kl-btn" onClick={onClose}>{c.cancel}</button>
        <button type="submit" className="kl-btn primary">{initial ? c.save : c.add}</button>
      </>}>
      <div className="kl-form-grid">
        <Select label={c.taskField} value={taskId} onChange={setTaskId} placeholder={c.select} className="is-span"
          options={flight.tasks.map(task => ({ value: task.id, label: task.label[locale], hint: `${task.duration} ${c.min}` }))} />
        <NumberField label={c.minutesField} value={minutes} onChange={setMinutes} suffix={c.min} min={1} max={180} locale={tag} autoFocus />
        <Select label={c.reasonField} value={reason} onChange={value => setReason(value as DelayReason)} placeholder={c.select}
          options={reasonOrder.map(item => ({ value: item, label: reasonLabels[item][locale] }))} />
        <div className="is-span">
          <TextField label={c.noteField} value={note} onChange={setNote} placeholder={c.notePlaceholder} maxLength={120} />
        </div>
      </div>
      <p className={`kl-form-preview${preview.after > preview.before ? ' is-shift' : ''}`}>
        {fmt(c.forecastHint, { a: fmtClock(preview.before, locale), b: fmtClock(preview.after, locale) })}
        {preview.after === preview.before && <small> · {c.absorbedShort}</small>}
      </p>
      {error && <ErrorLine text={error} />}
    </Modal>
  )
}
