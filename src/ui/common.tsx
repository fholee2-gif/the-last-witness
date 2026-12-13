import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

/* ------------------------------- Buttons -------------------------------- */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'subtle'
  full?: boolean
}

export function Button({ variant = 'primary', full = false, className = '', children, ...rest }: ButtonProps) {
  return (
    <button className={`btn btn-${variant} ${full ? 'btn-full' : ''} ${className}`} {...rest}>
      {children}
    </button>
  )
}

/* -------------------------------- Panels -------------------------------- */

export function Panel({ children, className = '', title, eyebrow }: { children: ReactNode; className?: string; title?: string; eyebrow?: string }) {
  return (
    <section className={`panel ${className}`}>
      {(title || eyebrow) && (
        <header className="panel-head">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          {title && <h2>{title}</h2>}
        </header>
      )}
      {children}
    </section>
  )
}

/* --------------------------------- Sheet -------------------------------- */

interface SheetProps {
  title: string
  subtitle?: string
  onClose?: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'normal' | 'wide' | 'tall'
}

export function Sheet({ title, subtitle, onClose, children, footer, size = 'normal' }: SheetProps) {
  useEffect(() => {
    if (!onClose) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <div className={`sheet sheet-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="sheet-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {onClose && (
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              ✕
            </button>
          )}
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>
  )
}

/* -------------------------------- Controls ------------------------------- */

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.05,
  format,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  format?: (value: number) => string
}) {
  return (
    <label className="control-row">
      <span className="control-label">
        {label}
        <em>{format ? format(value) : `${Math.round(value * 100)}%`}</em>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="control-row toggle-row">
      <span className="control-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`toggle ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </label>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
}) {
  return (
    <div className="control-row segmented-row">
      <span className="control-label">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button key={option.value} className={value === option.value ? 'active' : ''} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/* --------------------------------- Misc --------------------------------- */

export function Meter({ value, max, tone = 'gold', label }: { value: number; max: number; tone?: 'gold' | 'red' | 'green'; label?: string }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`meter-wrap ${label ? 'with-label' : ''}`}>
      {label && <span className="meter-label">{label}</span>}
      <div className="meter" role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-label={label ?? 'progress'}>
        <span className={`meter-fill ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'gold' | 'green' | 'red' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  )
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 3200)
    return () => window.clearTimeout(timer)
  }, [message, onDone])
  return (
    <div className="toast" role="status">
      {message}
    </div>
  )
}

/* ------------------------------- Typewriter ----------------------------- */

const SPEED_MS: Record<string, number> = { slow: 48, normal: 24, fast: 10, instant: 0 }

export function useTypewriter(text: string, speed: 'slow' | 'normal' | 'fast' | 'instant') {
  const ms = SPEED_MS[speed] ?? 24
  const [count, setCount] = useState(ms === 0 ? text.length : 0)

  useEffect(() => {
    if (ms === 0) {
      setCount(text.length)
      return
    }
    setCount(0)
    let index = 0
    const timer = window.setInterval(() => {
      index += 1
      setCount(index)
      if (index >= text.length) window.clearInterval(timer)
    }, ms)
    return () => window.clearInterval(timer)
  }, [text, ms])

  return {
    shown: text.slice(0, count),
    done: count >= text.length,
    skip: () => setCount(text.length),
  }
}

/* ----------------------------- Format helpers --------------------------- */

export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.round((ms % 60000) / 1000)
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`
}

export function formatDate(timestamp?: number): string {
  if (!timestamp) return 'Never'
  return new Date(timestamp).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
