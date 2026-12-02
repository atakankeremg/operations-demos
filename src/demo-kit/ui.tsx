/**
 * Demo arayüz kiti — beş demonun ortak form kontrolleri.
 *
 * Neden var: ham <select> tıklanınca işletim sisteminin kendi menüsü açılır ve
 * uygulamanın görünümüyle hiç ilgisi olmayan bir panel çıkar. Ham <input
 * type="number"> ise tarayıcının ok tuşlarını gösterir ve tutarı ayraçsız yazar.
 * İkisi de "bu bir prototip" izlenimi bırakır.
 *
 * Buradaki kontroller her demonun kendi paletini CSS değişkenlerinden alır;
 * davranış (klavye, odak, ARIA) tek yerde tanımlıdır.
 */

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** Panel body'ye taşınınca demonun değişkenlerini kaybeder; kopyalanacak olanlar */
const DK_VARS = ['--dk-surface', '--dk-surface-2', '--dk-text', '--dk-text-2', '--dk-line', '--dk-accent', '--dk-accent-soft', '--dk-radius', '--dk-font']

export interface Option {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

/* ------------------------------------------------------------------ Select */

interface SelectProps {
  /** Denetimli kullanım; verilmezse bileşen kendi değerini tutar */
  value?: string
  options: Option[]
  onChange?: (value: string) => void
  /** Denetimsiz kullanımda başlangıç değeri; verilmezse ilk seçenek */
  defaultValue?: string
  /**
   * Form alanı adı. Verilirse gizli bir input yazılır; böylece FormData ile
   * okunan formlarda ham <select> yerine doğrudan kullanılabilir.
   */
  name?: string
  required?: boolean
  label?: string
  /** Etiket dışarıda yazılıyorsa: metin yalnızca aria-label olarak kullanılır */
  hideLabel?: boolean
  placeholder?: string
  disabled?: boolean
  /** Panelin genişliği tetikleyiciden bağımsız olsun mu? */
  wide?: boolean
  className?: string
}

/**
 * Kendi paneli olan açılır liste.
 * Klavye: Boşluk/Enter/↓ açar, ↑↓ gezer, Home/End uçlara gider, Enter seçer,
 * Esc kapatır, harfe basınca o harfle başlayan seçeneğe atlar.
 */
export function Select({ value, options, onChange, defaultValue, name, required, label, hideLabel, placeholder = 'Seçin', disabled, wide, className = '' }: SelectProps) {
  const [open, setOpen] = useState(false)
  const controlled = value !== undefined
  const [innerValue, setInnerValue] = useState(() => defaultValue ?? options[0]?.value ?? '')
  const current = controlled ? value : innerValue
  const commit = (next: string) => {
    if (!controlled) setInnerValue(next)
    onChange?.(next)
  }
  const [active, setActive] = useState(() => Math.max(0, options.findIndex(option => option.value === current)))
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  /**
   * Panel body'ye taşınır: form bölümleri ve kaydırılan diyaloglar
   * `overflow` yüzünden listeyi kırpıyordu. Konum tetikleyiciden ölçülür,
   * aşağıda yer yoksa yukarı açılır.
   */
  const [anchor, setAnchor] = useState<{ left: number; width: number; top?: number; bottom?: number; vars: Record<string, string> } | null>(null)
  const typeRef = useRef({ text: '', at: 0 })
  const listId = useId()

  const selected = options.find(option => option.value === current)

  const close = useCallback((focusTrigger = true) => {
    setOpen(false)
    if (focusTrigger) rootRef.current?.querySelector<HTMLButtonElement>('.dk-select__trigger')?.focus()
  }, [])

  // Dışarı tıklanınca kapanır
  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || listRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // Açılınca seçili seçenek görünür olsun.
  // Bağımlılıkta yalnızca `open` var: options dizisi çağrı yerinde satır içi
  // oluşturulduğu için her render'da kimliği değişir; listeye koyulursa etki
  // her render'da yeniden çalışır ve harfle atlama anında geri alınır.
  const optionsRef = useRef(options)
  optionsRef.current = options
  const currentRef = useRef(current)
  currentRef.current = current
  useEffect(() => {
    if (!open) return
    const list = optionsRef.current
    setActive(Math.max(0, list.findIndex(option => option.value === currentRef.current)))
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const measure = useCallback(() => {
    const trigger = rootRef.current?.querySelector<HTMLElement>('.dk-select__trigger')
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    const style = getComputedStyle(rootRef.current!)
    const vars: Record<string, string> = {}
    for (const name of DK_VARS) {
      const value = style.getPropertyValue(name).trim()
      if (value) vars[name] = value
    }
    const dropUp = below < 220 && rect.top > below
    setAnchor({
      left: Math.round(rect.left),
      width: Math.round(rect.width),
      top: dropUp ? undefined : Math.round(rect.bottom + 6),
      bottom: dropUp ? Math.round(window.innerHeight - rect.top + 6) : undefined,
      vars
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) { setAnchor(null); return }
    measure()
    const onMove = () => measure()
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open, measure])

  const move = (delta: number) => {
    setActive(current => {
      let next = current
      for (let step = 0; step < options.length; step += 1) {
        next = (next + delta + options.length) % options.length
        if (!options[next].disabled) break
      }
      requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }))
      return next
    })
  }

  const pick = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    commit(option.value)
    close()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault()
        setOpen(true)
      }
      return
    }
    switch (event.key) {
      case 'Escape': event.preventDefault(); close(); break
      case 'ArrowDown': event.preventDefault(); move(1); break
      case 'ArrowUp': event.preventDefault(); move(-1); break
      case 'Home': event.preventDefault(); setActive(0); break
      case 'End': event.preventDefault(); setActive(options.length - 1); break
      case 'Enter': case ' ': event.preventDefault(); pick(active); break
      case 'Tab': close(false); break
      default:
        if (event.key.length !== 1) return
        // Harfe basınca o harfle başlayan seçeneğe atla (yazmaya devam edince birleştirir)
        {
          const now = Date.now()
          typeRef.current.text = now - typeRef.current.at > 700 ? event.key : typeRef.current.text + event.key
          typeRef.current.at = now
          const needle = typeRef.current.text.toLocaleLowerCase('tr-TR')
          const found = options.findIndex(option => option.label.toLocaleLowerCase('tr-TR').startsWith(needle))
          if (found >= 0) setActive(found)
        }
    }
  }

  return (
    <div ref={rootRef} className={`dk-select${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''} ${className}`.trim()}>
      {label && !hideLabel && <span className="dk-select__label">{label}</span>}
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        className="dk-select__trigger"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-label={label}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => setOpen(current => !current)}
        onKeyDown={onKeyDown}
      >
        <span className={selected ? '' : 'dk-select__placeholder'}>{selected?.label || placeholder}</span>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9.5 6 6 6-6" />
        </svg>
      </button>

      {open && anchor && createPortal((
        <div
          ref={listRef}
          id={listId}
          className={`dk-select__panel dk-pop${wide ? ' is-wide' : ''}`}
          role="listbox"
          aria-label={label}
          tabIndex={-1}
          style={{
            position: 'fixed',
            left: anchor.left,
            top: anchor.top ?? 'auto',
            bottom: anchor.bottom ?? 'auto',
            minWidth: anchor.width,
            ...anchor.vars
          } as React.CSSProperties}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              role="option"
              aria-selected={option.value === current}
              aria-disabled={option.disabled}
              data-active={index === active}
              className={`dk-select__option${option.value === current ? ' is-selected' : ''}${option.disabled ? ' is-disabled' : ''}`}
              onPointerEnter={() => !option.disabled && setActive(index)}
              onClick={() => pick(index)}
            >
              <span>{option.label}</span>
              {option.hint && <small>{option.hint}</small>}
              {option.value === current && (
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              )}
            </div>
          ))}
        </div>
      ), document.body)}
    </div>
  )
}

/* ------------------------------------------------------------- NumberField */

interface NumberFieldProps {
  value: number
  onChange: (value: number) => void
  label?: string
  /** Başa gelen işaret: ₺, $ … */
  prefix?: string
  /** Sona gelen birim: kg, adet … */
  suffix?: string
  min?: number
  max?: number
  locale?: string
  hint?: React.ReactNode
  autoFocus?: boolean
  name?: string
  id?: string
}

/**
 * Tutar alanı. Odakta değilken ayraçlı yazar (1.460.000), odaklanınca ham
 * rakama döner ki düzenlemek kolay olsun. Tarayıcının ok tuşları yok.
 */
export function NumberField({ value, onChange, label, prefix, suffix, min, max, locale = 'tr-TR', hint, autoFocus, name, id }: NumberFieldProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const fieldId = useId()
  const inputId = id || fieldId

  const formatted = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value), [value, locale])

  const commit = (raw: string) => {
    // Ayraçları at, sayıya çevir, sınırlara sıkıştır
    const digits = raw.replace(/[^\d-]/g, '')
    if (!digits) return
    let next = Number(digits)
    if (Number.isNaN(next)) return
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    onChange(next)
  }

  return (
    <div className="dk-field">
      {label && <label className="dk-field__label" htmlFor={inputId}>{label}</label>}
      <div className="dk-field__box">
        {prefix && <span className="dk-field__affix">{prefix}</span>}
        <input
          id={inputId}
          name={name}
          className="dk-field__input"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          value={editing ? draft : formatted}
          onFocus={event => { setEditing(true); setDraft(String(value)); requestAnimationFrame(() => event.target.select()) }}
          onChange={event => { setDraft(event.target.value); commit(event.target.value) }}
          onBlur={() => setEditing(false)}
          aria-valuemin={min}
          aria-valuemax={max}
        />
        {suffix && <span className="dk-field__affix is-suffix">{suffix}</span>}
      </div>
      {hint && <small className="dk-field__hint">{hint}</small>}
    </div>
  )
}

/* --------------------------------------------------------------- TextField */

interface TextFieldProps {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  maxLength?: number
  type?: 'text' | 'date'
  min?: string
  required?: boolean
  autoFocus?: boolean
  name?: string
  hint?: React.ReactNode
}

export function TextField({ value, onChange, label, placeholder, maxLength, type = 'text', min, required, autoFocus, name, hint }: TextFieldProps) {
  const inputId = useId()
  return (
    <div className="dk-field">
      {label && <label className="dk-field__label" htmlFor={inputId}>{label}</label>}
      <div className={`dk-field__box${type === 'date' ? ' is-date' : ''}`}>
        <input
          id={inputId}
          name={name}
          className="dk-field__input"
          type={type}
          value={value}
          min={min}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={event => onChange(event.target.value)}
        />
      </div>
      {hint && <small className="dk-field__hint">{hint}</small>}
    </div>
  )
}

/* ------------------------------------------------------------------- Empty */

export function Empty({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) {
  return (
    <div className="dk-empty">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7h16v13H4zM4 7l2-3h12l2 3M9 12h6" />
      </svg>
      <b>{title}</b>
      {detail && <p>{detail}</p>}
      {action}
    </div>
  )
}

/* ---------------------------------------------------------------- Skeleton */

/** Yükleniyor iskeleti: boş ekran yerine gelecek içeriğin şekli */
export function Skeleton({ rows = 4, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`dk-skeleton ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <i key={index} style={{ ['--dk-i' as string]: index }} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------ göreli zaman */

/** "2 gün önce" — mutlak tarihten daha hızlı okunur; tam tarih title'da kalır */
export function relativeTime(iso: string, locale = 'tr-TR', now = Date.now()) {
  const diff = new Date(iso).getTime() - now
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (abs < hour) return rtf.format(Math.round(diff / minute), 'minute')
  if (abs < day) return rtf.format(Math.round(diff / hour), 'hour')
  if (abs < 30 * day) return rtf.format(Math.round(diff / day), 'day')
  if (abs < 365 * day) return rtf.format(Math.round(diff / (30 * day)), 'month')
  return rtf.format(Math.round(diff / (365 * day)), 'year')
}
