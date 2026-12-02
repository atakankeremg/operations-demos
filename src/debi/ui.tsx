/**
 * Debi'ye özel küçük bileşenler: diyalog katmanı, ondalıklı alan,
 * tarih-saat alanı, metin alanı ve basınç sparkline'ı.
 * demo-kit'teki NumberField tam sayı yazar; basınç (3,8 bar) için ondalık gerekiyor.
 */

import React, { useEffect, useId, useRef, useState } from 'react'

/* ------------------------------------------------------------------ Modal */

export function Modal({ title, lead, onClose, onSubmit, children, footer, wide }: {
  title: string
  lead?: React.ReactNode
  onClose: () => void
  onSubmit?: () => void
  children: React.ReactNode
  footer: React.ReactNode
  wide?: boolean
}) {
  const headingId = useId()
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    // İlk alan odaklanır; autoFocus yerine burada: Select düğmeleri de kapsansın
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, .dk-select__trigger')?.focus()
    })
  }, [])

  /* Esc diyaloğu kapatır; olay kabuğa ulaşmasın, yoksa kabuk demodan çıkar */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    event.preventDefault()
    onClose()
  }

  return (
    <div className="db-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }} onKeyDown={onKeyDown}>
      <form
        ref={formRef}
        className={`db-modal dk-pop${wide ? ' is-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        onSubmit={event => { event.preventDefault(); onSubmit?.() }}
      >
        <h2 id={headingId}>{title}</h2>
        {lead && <p className="db-modal-lead">{lead}</p>}
        {children}
        <footer>{footer}</footer>
      </form>
    </div>
  )
}

/* ----------------------------------------------------------- DecimalField */

/** Ondalıklı sayı alanı: TR'de virgül, EN'de nokta; odak çıkınca biçimler */
export function DecimalField({ value, onChange, label, suffix, min, max, digits = 1, locale, hint, error, id }: {
  value: number
  onChange: (value: number) => void
  label: string
  suffix?: string
  min?: number
  max?: number
  digits?: number
  locale: string
  hint?: React.ReactNode
  error?: string
  id?: string
}) {
  const fieldId = useId()
  const inputId = id || fieldId
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const format = (val: number) => val.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })

  const parse = (raw: string) => {
    const normalised = raw.replace(/\s/g, '').replace(',', '.')
    const next = Number(normalised)
    if (!normalised || Number.isNaN(next)) return
    let clamped = next
    if (min !== undefined) clamped = Math.max(min, clamped)
    if (max !== undefined) clamped = Math.min(max, clamped)
    onChange(Math.round(clamped * 10 ** digits) / 10 ** digits)
  }

  return (
    <div className={`dk-field${error ? ' has-error' : ''}`}>
      <label className="dk-field__label" htmlFor={inputId}>{label}</label>
      <div className="dk-field__box">
        <input
          id={inputId}
          className="dk-field__input"
          inputMode="decimal"
          autoComplete="off"
          value={editing ? draft : format(value)}
          onFocus={event => { setEditing(true); setDraft(format(value)); requestAnimationFrame(() => event.target.select()) }}
          onChange={event => { setDraft(event.target.value); parse(event.target.value) }}
          onBlur={() => setEditing(false)}
          aria-invalid={error ? true : undefined}
        />
        {suffix && <span className="dk-field__affix is-suffix">{suffix}</span>}
      </div>
      {error ? <small className="dk-field__hint is-error" role="alert">{error}</small> : hint && <small className="dk-field__hint">{hint}</small>}
    </div>
  )
}

/* ------------------------------------------------------------- StampField */

export function StampField({ value, onChange, label, type = 'datetime-local', max, min }: {
  value: string
  onChange: (value: string) => void
  label: string
  type?: 'datetime-local' | 'date'
  max?: string
  min?: string
}) {
  const inputId = useId()
  return (
    <div className="dk-field">
      <label className="dk-field__label" htmlFor={inputId}>{label}</label>
      <div className="dk-field__box is-date">
        <input id={inputId} className="dk-field__input" type={type} value={value} min={min} max={max} onChange={event => onChange(event.target.value)} />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- TextArea */

export function TextArea({ value, onChange, label, placeholder, rows = 3, maxLength = 240, error }: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  rows?: number
  maxLength?: number
  error?: string
}) {
  const inputId = useId()
  return (
    <div className={`dk-field${error ? ' has-error' : ''}`}>
      <label className="dk-field__label" htmlFor={inputId}>{label}</label>
      <div className="dk-field__box is-area">
        <textarea id={inputId} className="dk-field__input" rows={rows} maxLength={maxLength} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} aria-invalid={error ? true : undefined} />
      </div>
      {error && <small className="dk-field__hint is-error" role="alert">{error}</small>}
    </div>
  )
}

/* ------------------------------------------------------------- Sparkline */

/** Son ölçümlerin küçük çizgisi; eşik kesikli, eşik altı noktalar turuncu */
export function Sparkline({ values, threshold, target, width = 220, height = 48, label }: {
  values: number[]
  threshold?: number
  target?: number
  width?: number
  height?: number
  label: string
}) {
  if (values.length === 0) return null
  const pad = 6
  const pool = [...values, threshold ?? values[0], target ?? values[0]]
  const lo = Math.min(...pool) - 0.2
  const hi = Math.max(...pool) + 0.2
  const x = (index: number) => pad + (index / Math.max(1, values.length - 1)) * (width - pad * 2)
  const y = (value: number) => height - pad - ((value - lo) / (hi - lo)) * (height - pad * 2)
  const points = values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
  const last = values[values.length - 1]
  return (
    <svg className="db-spark" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} preserveAspectRatio="none">
      {target !== undefined && <line x1={pad} x2={width - pad} y1={y(target)} y2={y(target)} className="db-spark-target" />}
      {threshold !== undefined && <line x1={pad} x2={width - pad} y1={y(threshold)} y2={y(threshold)} className="db-spark-threshold" />}
      <polyline points={points} className="db-spark-line" />
      {values.map((value, index) => (
        <circle key={index} cx={x(index)} cy={y(value)} r={index === values.length - 1 ? 3.2 : 2} className={`db-spark-dot${threshold !== undefined && value < threshold ? ' is-low' : ''}${index === values.length - 1 ? ' is-last' : ''}`} />
      ))}
      <title>{`${label}: ${last}`}</title>
    </svg>
  )
}
