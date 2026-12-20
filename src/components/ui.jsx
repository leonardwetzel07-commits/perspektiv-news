import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { SOURCES_BY_ID } from '../data/sources'
import { REGIONS } from '../data/taxonomy'

/** Einheitliches typografisches Monogramm statt Verlagslogo. */
export function SourceBadge({ sourceId, size = 'md' }) {
  const dims = size === 'lg' ? 'h-14 w-14 text-sm' : size === 'sm' ? 'h-8 w-8 text-[9px]' : 'h-10 w-10 text-[10px]'
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-line bg-paper font-mono font-semibold tracking-wider text-ink ${dims}`}
      aria-hidden="true"
    >
      {sourceId}
    </span>
  )
}

export function RegionDot({ region, className = '' }) {
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${className}`} style={{ background: REGIONS[region].gradient[1] }} aria-hidden="true" />
}

export function RegionTag({ region }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 font-mono text-[10px] tracking-wide text-muted uppercase">
      <RegionDot region={region} />
      {REGIONS[region].label}
    </span>
  )
}

export function sourceName(id) {
  return SOURCES_BY_ID[id]?.name ?? id
}

export function Toggle({ checked, onChange, label, description, id }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-surface shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

export function Chip({ active, onClick, children, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-soft hover:border-ink/40'
      }`}
    >
      {children}
    </button>
  )
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-line bg-paper p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-2 flex items-end justify-between gap-2 px-1">
      <h2 className="font-mono text-[11px] tracking-[0.14em] text-muted uppercase">{children}</h2>
      {action}
    </div>
  )
}

export function Panel({ children, className = '' }) {
  return <section className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</section>
}

/**
 * Bottom Sheet innerhalb des App-Rahmens. Schließt per Escape, Hintergrund-Tipp oder X.
 */
export function Sheet({ open, onClose, title, subtitle, children, footer }) {
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    panelRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <div className="animate-fade-in absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-sheet-in relative flex max-h-[88%] flex-col rounded-t-3xl border-t border-line bg-surface shadow-2xl outline-none"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-2">
          <div className="min-w-0">
            <h2 className="font-serif text-lg leading-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="-mr-1 rounded-full p-1.5 text-muted hover:bg-paper hover:text-ink" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  )
}
