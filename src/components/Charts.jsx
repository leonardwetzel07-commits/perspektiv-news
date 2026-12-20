import { REGIONS } from '../data/taxonomy'
import { toPercentages } from '../lib/feed'
import { useStore } from '../state/store'

const useChartColor = () => {
  const { state } = useStore()
  const dark = state.settings.theme === 'dark'
  return (region) => (dark ? REGIONS[region].chartDark : REGIONS[region].chart)
}

/** Donut der Regionsverteilung mit Legende (Identität nie nur über Farbe). */
export function RegionDonut({ shares, total }) {
  const color = useChartColor()
  const pcts = toPercentages(shares.map((s) => s.share))
  const R = 42
  const C = 2 * Math.PI * R
  const GAP = total > 0 && shares.filter((s) => s.count).length > 1 ? 2 : 0
  let offset = 0

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 110 110" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label="Verteilung der gelesenen Artikel nach Weltregion">
        <circle cx="55" cy="55" r={R} fill="none" stroke="var(--app-line)" strokeWidth="14" />
        {shares.map((s) => {
          if (!s.count) return null
          const len = s.share * C
          const seg = (
            <circle
              key={s.region}
              cx="55"
              cy="55"
              r={R}
              fill="none"
              stroke={color(s.region)}
              strokeWidth="14"
              strokeDasharray={`${Math.max(len - GAP, 0.5)} ${C}`}
              strokeDashoffset={-offset}
            >
              <title>{`${REGIONS[s.region].label}: ${s.count} (${Math.round(s.share * 100)} %)`}</title>
            </circle>
          )
          offset += len
          return seg
        })}
        <text x="55" y="55" transform="rotate(90 55 55)" textAnchor="middle" dominantBaseline="central" className="fill-ink font-serif" fontSize="20">
          {total}
        </text>
        <text x="55" y="72" transform="rotate(90 55 55)" textAnchor="middle" className="fill-[var(--app-muted)] font-mono" fontSize="7">
          GELESEN
        </text>
      </svg>
      <ul className="flex-1 space-y-1.5">
        {shares.map((s, i) => (
          <li key={s.region} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color(s.region) }} aria-hidden="true" />
            <span className={`flex-1 ${s.count ? 'text-ink' : 'text-muted'}`}>{REGIONS[s.region].label}</span>
            <span className="font-mono text-ink-soft tabular-nums">{pcts[i]} %</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Gelesene Artikel pro Tag der letzten 7 Tage. */
export function WeekBars({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count))
  return (
    <div className="flex h-28 items-end gap-2" role="img" aria-label="Gelesene Artikel pro Tag, letzte 7 Tage">
      {days.map((d, i) => (
        <div key={d.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${d.count}`}>
          <span className="font-mono text-[10px] text-muted opacity-0 transition-opacity group-hover:opacity-100">{d.count}</span>
          <div
            className={`w-full max-w-7 rounded-t ${i === days.length - 1 ? 'bg-accent' : 'bg-ink-soft/50'}`}
            style={{ height: `${Math.max((d.count / max) * 80, d.count ? 6 : 2)}%` }}
          />
          <span className="font-mono text-[10px] text-muted">{d.label.replace('.', '')}</span>
        </div>
      ))}
    </div>
  )
}
