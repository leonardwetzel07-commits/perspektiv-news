import { Scale } from 'lucide-react'
import { REGIONS, REGION_ORDER } from '../data/taxonomy'
import { useStore } from '../state/store'
import { Chip, RegionDot, Segmented, Toggle } from './ui'

/** Manuelle Filter + Regions-Balance. Wird im Feed-Sheet und im Profil verwendet. */
export default function FilterControls() {
  const { state, dispatch } = useStore()
  const { filters } = state
  const setFilter = (key, value) => dispatch({ type: 'setFilter', key, value })

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-medium text-ink">Weltregionen der Quellen</p>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={filters.regions.length === 0} onClick={() => setFilter('regions', [])}>
            Alle
          </Chip>
          {REGION_ORDER.map((r) => (
            <Chip key={r} active={filters.regions.includes(r)} onClick={() => dispatch({ type: 'toggleRegionFilter', region: r })}>
              <RegionDot region={r} />
              {REGIONS[r].label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-ink">Sprache</p>
        <Segmented
          label="Sprache"
          value={filters.language}
          onChange={(v) => setFilter('language', v)}
          options={[
            { value: 'all', label: 'Alle' },
            { value: 'de', label: 'DE' },
            { value: 'en', label: 'EN' },
          ]}
        />
      </div>

      <div className="divide-y divide-line">
        <Toggle
          id="flt-free"
          checked={filters.freeOnly}
          onChange={(v) => setFilter('freeOnly', v)}
          label="Nur frei zugängliche Artikel"
          description="Blendet Artikel hinter einer Paywall aus."
        />
        <Toggle
          id="flt-followed"
          checked={filters.followedOnly}
          onChange={(v) => setFilter('followedOnly', v)}
          label="Nur gefolgte Quellen"
          description="Zeigt ausschließlich Quellen, denen du folgst."
        />
      </div>

      <div className={`rounded-2xl border p-4 transition-colors ${filters.regionBalance ? 'border-accent bg-accent-soft' : 'border-line'}`}>
        <Toggle
          id="flt-balance"
          checked={filters.regionBalance}
          onChange={(v) => setFilter('regionBalance', v)}
          label={
            <span className="inline-flex items-center gap-2">
              <Scale className="h-4 w-4" /> Regions-Balance
            </span>
          }
          description="Sorgt für Abwechslung: Auf eine Region folgt möglichst eine andere. Innerhalb jeder Region bleibt die Reihenfolge chronologisch – transparent und nachvollziehbar."
        />
      </div>
    </div>
  )
}
