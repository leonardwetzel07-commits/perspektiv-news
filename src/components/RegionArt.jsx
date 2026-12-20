import { useId } from 'react'
import { REGIONS, TOPICS } from '../data/taxonomy'

/** Deterministischer Pseudo-Zufall, damit jede Karte stabil „ihre" Grafik behält. */
function seeded(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 10000) / 10000
  }
}

function Pattern({ kind, rand, color }) {
  switch (kind) {
    case 'waves':
      return Array.from({ length: 9 }, (_, i) => {
        const y = 40 + i * 30
        const amp = 8 + rand() * 14
        const phase = rand() * 80
        return (
          <path
            key={i}
            d={`M -20 ${y} C ${60 + phase} ${y - amp}, ${140 + phase} ${y + amp}, 220 ${y} S ${360 - phase} ${y - amp}, 440 ${y}`}
            fill="none"
            stroke={color}
            strokeOpacity={0.1 + (i % 3) * 0.05}
            strokeWidth={1.4}
          />
        )
      })
    case 'grid': {
      const bars = Array.from({ length: 14 }, (_, i) => {
        const h = 30 + rand() * 150
        return <rect key={`b${i}`} x={16 + i * 28} y={300 - h} width={14} height={h} rx={3} fill={color} fillOpacity={0.08 + rand() * 0.08} />
      })
      const lines = Array.from({ length: 6 }, (_, i) => (
        <line key={`l${i}`} x1={0} x2={400} y1={50 + i * 45} y2={50 + i * 45} stroke={color} strokeOpacity={0.08} />
      ))
      return [...lines, ...bars]
    }
    case 'circuit':
      return Array.from({ length: 12 }, (_, i) => {
        const x = Math.round(rand() * 10) * 40
        const y = Math.round(rand() * 7) * 40
        const len = 40 + Math.round(rand() * 3) * 40
        const vertical = rand() > 0.5
        return (
          <g key={i} stroke={color} strokeOpacity={0.18} strokeWidth={1.5} fill="none">
            <path d={vertical ? `M ${x} ${y} v ${len} h 40` : `M ${x} ${y} h ${len} v 40`} />
            <circle cx={x} cy={y} r={4} fill={color} fillOpacity={0.25} />
          </g>
        )
      })
    case 'rings': {
      const cx = 260 + rand() * 80
      const cy = 80 + rand() * 80
      return Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={cx} cy={cy} r={30 + i * 32} fill="none" stroke={color} strokeOpacity={0.16 - i * 0.012} strokeWidth={1.4} />
      ))
    }
    case 'diagonal':
      return Array.from({ length: 22 }, (_, i) => (
        <line key={i} x1={-150 + i * 30} y1={320} x2={50 + i * 30} y2={-20} stroke={color} strokeOpacity={i % 4 === 0 ? 0.2 : 0.08} strokeWidth={i % 4 === 0 ? 2 : 1} />
      ))
    case 'dots':
    default:
      return Array.from({ length: 10 * 8 }, (_, i) => {
        const x = 20 + (i % 10) * 40
        const y = 20 + Math.floor(i / 10) * 40
        return <circle key={i} cx={x} cy={y} r={1.5 + rand() * 2.5} fill={color} fillOpacity={0.12 + rand() * 0.12} />
      })
  }
}

/**
 * Generierte Regions-/Themen-Grafik als Ersatz für Pressefotos.
 * Farbe = Weltregion der Quelle (Perspektive), Muster & Icon = Themenfeld.
 */
export default function RegionArt({ seed, region, topic, label, place, className = '', children }) {
  const gid = useId().replace(/:/g, '')
  const r = REGIONS[region]
  const t = TOPICS[topic]
  const Icon = t.icon
  const rand = seeded(seed)
  const angle = Math.round(rand() * 360)

  return (
    <div className={`relative overflow-hidden ${className}`} role="img" aria-label={`Grafik: ${t.label}, Perspektive ${r.label}`}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`g${gid}`} gradientTransform={`rotate(${angle} .5 .5)`}>
            <stop offset="0%" stopColor={r.gradient[0]} />
            <stop offset="55%" stopColor={r.gradient[1]} />
            <stop offset="100%" stopColor={r.gradient[2]} />
          </linearGradient>
          <radialGradient id={`v${gid}`} cx="0.3" cy="0.2" r="0.9">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#g${gid})`} />
        <Pattern kind={t.pattern} rand={rand} color={r.accent} />
        <rect width="400" height="300" fill={`url(#v${gid})`} />
      </svg>

      <Icon aria-hidden="true" strokeWidth={1} className="absolute -right-6 -bottom-6 h-40 w-40 text-white/10" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
        <span className="rounded-full bg-black/25 px-2.5 py-1 font-mono text-[10px] tracking-wider text-white/90 uppercase backdrop-blur-sm">
          {t.label}
        </span>
        {place && (
          <span className="rounded-full bg-black/25 px-2.5 py-1 font-mono text-[10px] tracking-wider text-white/80 uppercase backdrop-blur-sm">
            {place}
          </span>
        )}
      </div>

      {label && (
        <div className="absolute inset-x-0 bottom-0 p-4">
          <Icon aria-hidden="true" strokeWidth={1.5} className="mb-2 h-6 w-6" style={{ color: r.accent }} />
          <p className="font-serif text-xl leading-snug text-white drop-shadow-sm">{label}</p>
        </div>
      )}
      {children}
    </div>
  )
}
