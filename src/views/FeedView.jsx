import { useMemo } from 'react'
import { Clock, RefreshCw, Scale, SlidersHorizontal } from 'lucide-react'
import ArticleCard from '../components/ArticleCard'
import ClusterCard from '../components/ClusterCard'
import { Chip, RegionDot, Segmented } from '../components/ui'
import { STATES } from '../data/states'
import { REGIONS, REGION_ORDER } from '../data/taxonomy'
import { balanceByRegion, buildFeedItems, filterArticles, formatAbsolute, formatRelative } from '../lib/feed'
import { useData } from '../state/data'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'

export default function FeedView() {
  const { state, dispatch } = useStore()
  const ui = useUI()
  const { filters } = state
  const data = useData()

  const items = useMemo(() => {
    const built = buildFeedItems(filterArticles(state, data.articles), data.clustersById)
    return filters.regionBalance && filters.mode !== 'germany' ? balanceByRegion(built) : built
  }, [state, filters.regionBalance, data.articles, data.clustersById])
  const failed = data.sources.filter((s) => !s.ok).map((s) => s.id)

  const germany = filters.mode === 'germany'
  const activeCount = germany
    ? filters.states.length + filters.freeOnly + filters.followedOnly
    : filters.regions.length + (filters.language !== 'all') + filters.freeOnly + filters.followedOnly + filters.regionBalance

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h1 className="font-serif text-2xl leading-none tracking-tight text-ink">Perspektiv</h1>
            <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
              {germany ? 'Deutschland · Bund & Länder' : 'Weltpolitik · alle Perspektiven'}
            </p>
          </div>
          <Segmented
            label="Nachrichtenbereich"
            value={filters.mode}
            onChange={(v) => {
              dispatch({ type: 'setFilter', key: 'mode', value: v })
              ui.scrollToTop()
            }}
            options={[
              { value: 'world', label: 'Welt' },
              { value: 'germany', label: 'Deutschland' },
            ]}
          />
          <button
            type="button"
            onClick={ui.openFilters}
            className="relative inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium text-ink"
            aria-label={`Filter öffnen${activeCount ? `, ${activeCount} aktiv` : ''}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden min-[420px]:inline">Filter</span>
            {activeCount > 0 && <span className="rounded-full bg-accent-soft px-1.5 font-mono text-[10px] text-accent">{activeCount}</span>}
          </button>
        </div>
        {germany ? (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5" aria-label="Nach Bundesland filtern">
            <Chip active={filters.states.length === 0} onClick={() => dispatch({ type: 'setFilter', key: 'states', value: [] })}>
              Ganz Deutschland
            </Chip>
            <Chip active={filters.states.includes('DE')} onClick={() => dispatch({ type: 'toggleStateFilter', code: 'DE' })} title="Meldungen ohne Bundesland-Bezug">
              Bundesweit
            </Chip>
            {STATES.map((s) => (
              <Chip key={s.code} active={filters.states.includes(s.code)} onClick={() => dispatch({ type: 'toggleStateFilter', code: s.code })}>
                {s.name}
              </Chip>
            ))}
          </div>
        ) : (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5">
          <Chip active={filters.regions.length === 0} onClick={() => dispatch({ type: 'setFilter', key: 'regions', value: [] })}>
            Alle Regionen
          </Chip>
          {REGION_ORDER.map((r) => (
            <Chip key={r} active={filters.regions.includes(r)} onClick={() => dispatch({ type: 'toggleRegionFilter', region: r })}>
              <RegionDot region={r} />
              {REGIONS[r].label}
            </Chip>
          ))}
          <Chip active={filters.regionBalance} onClick={() => dispatch({ type: 'setFilter', key: 'regionBalance', value: !filters.regionBalance })} title="Regions-Balance">
            <Scale className="h-3.5 w-3.5" /> Balance
          </Chip>
        </div>
        )}
      </header>

      {data.mode === 'live' && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2 text-xs text-ink-soft">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          <span className="min-w-0 flex-1">
            Live · Stand {formatRelative(data.generatedAt)}
            <span className="text-muted" title={formatAbsolute(data.generatedAt)}>
              {' '}· aktualisiert sich etwa alle 15 Min.{failed.length ? ` · nicht erreichbar: ${failed.join(', ')}` : ''}
            </span>
          </span>
          <button type="button" onClick={data.refresh} disabled={data.refreshing} className="rounded-full p-1.5 text-muted hover:bg-paper hover:text-ink disabled:opacity-50" aria-label="Jetzt neu laden">
            <RefreshCw className={`h-4 w-4 ${data.refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      )}
      {data.mode === 'demo' && (
        <p className="mx-4 mt-3 rounded-2xl border border-dashed border-line px-3 py-2 text-xs text-muted">
          Offline-Modus: Es werden fiktive Beispielmeldungen angezeigt. Die Online-Version lädt echte Schlagzeilen aus offiziellen RSS-Feeds.
        </p>
      )}

      <p className="flex items-center gap-1.5 px-5 pt-3 pb-1 font-mono text-[10px] tracking-wide text-muted uppercase">
        {filters.regionBalance && !germany ? <Scale className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
        {filters.regionBalance && !germany ? 'Regions-Balance aktiv · je Region chronologisch' : 'Chronologisch · neueste zuerst · kein Algorithmus'}
        <span className="ml-auto">{items.length} Einträge</span>
      </p>

      <div className="space-y-4 px-4 pt-2 pb-6">
        {items.map((item) =>
          item.type === 'cluster' ? (
            <ClusterCard key={item.key} cluster={item.cluster} articles={item.articles} />
          ) : (
            <ArticleCard key={item.key} article={item.article} />
          ),
        )}
        {items.length === 0 && (
          <div className="rounded-3xl border border-dashed border-line p-8 text-center">
            <p className="font-serif text-lg text-ink">
              {germany && data.mode !== 'live' ? 'Deutschland-Modus nur online verfügbar' : 'Keine Meldungen für diese Filter'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {germany && data.mode !== 'live'
                ? 'Inlands- und Regionalnachrichten kommen aus den Live-Feeds der Online-Version.'
                : 'Lockere die Filter oder hebe Stummschaltungen auf.'}
            </p>
            <button type="button" onClick={() => dispatch({ type: 'resetFilters' })} className="mt-4 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper">
              Filter zurücksetzen
            </button>
          </div>
        )}
        {items.length > 0 && (
          <p className="py-4 text-center font-mono text-[10px] tracking-wide text-muted uppercase">Du bist auf dem neuesten Stand · Ende des Feeds</p>
        )}
      </div>
    </div>
  )
}
