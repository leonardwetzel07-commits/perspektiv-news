import { useState } from 'react'
import { ArrowLeft, ChevronRight, Layers } from 'lucide-react'
import ClusterCard from '../components/ClusterCard'
import CompactArticle from '../components/CompactArticle'
import RegionArt from '../components/RegionArt'
import { RegionDot } from '../components/ui'
import { SOURCES_BY_ID } from '../data/sources'
import { REGIONS, REGION_ORDER } from '../data/taxonomy'
import { formatRelative, sortNewestFirst } from '../lib/feed'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'
import { useData } from '../state/data'

function clusterArticles(cluster, mutedSources, articlesById) {
  return cluster.articleIds
    .map((id) => articlesById[id])
    .filter((a) => a && !mutedSources.includes(a.sourceId))
    .sort(sortNewestFirst)
}

function CoverageBar({ articles }) {
  return (
    <div className="grid grid-cols-5 gap-1" aria-label="Abdeckung nach Weltregion">
      {REGION_ORDER.map((r) => {
        const ids = articles.filter((a) => SOURCES_BY_ID[a.sourceId].region === r).map((a) => a.sourceId)
        return (
          <div key={r} className="min-w-0">
            <div className="h-1.5 rounded-full" style={{ background: ids.length ? REGIONS[r].gradient[1] : 'var(--app-line)' }} />
            <p className="mt-1 truncate font-mono text-[9px] text-muted uppercase" title={REGIONS[r].label}>
              {REGIONS[r].short} {ids.length ? `· ${ids.join(', ')}` : '· –'}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function ClusterDetail({ cluster, onBack }) {
  const { state } = useStore()
  const { articlesById } = useData()
  const articles = clusterArticles(cluster, state.mutedSources, articlesById)
  return (
    <div>
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-paper/90 px-2 py-2.5 backdrop-blur-md">
        <button type="button" onClick={onBack} className="rounded-full p-2 text-ink hover:bg-surface" aria-label="Zurück zur Themenübersicht">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted uppercase">Themen-Cluster</p>
          <h1 className="truncate font-serif text-lg leading-tight text-ink">{cluster.title}</h1>
        </div>
      </header>
      <div className="space-y-5 px-4 py-4">
        <p className="text-sm leading-relaxed text-ink-soft">{cluster.description}</p>
        <CoverageBar articles={articles} />
        {articles.length >= 2 ? (
          <ClusterCard cluster={cluster} articles={articles} />
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Zu wenige sichtbare Quellen – hebe Stummschaltungen auf, um zu vergleichen.</p>
        )}
        <div>
          <h2 className="mb-2 px-1 font-mono text-[11px] tracking-[0.14em] text-muted uppercase">Nebeneinander nach Region</h2>
          <div className="space-y-4">
            {REGION_ORDER.map((r) => {
              const list = articles.filter((a) => SOURCES_BY_ID[a.sourceId].region === r)
              if (!list.length) return null
              return (
                <section key={r}>
                  <p className="mb-1.5 flex items-center gap-2 px-1 text-xs font-semibold text-ink">
                    <RegionDot region={r} /> {REGIONS[r].label}
                  </p>
                  <div className="space-y-2">
                    {list.map((a) => (
                      <CompactArticle key={a.id} article={a} showRegion={false} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ClustersView() {
  const { state } = useStore()
  const ui = useUI()
  const { clusters: allClusters, articlesById, mode } = useData()
  const [openId, setRawOpenId] = useState(null)
  const setOpenId = (id) => {
    setRawOpenId(id)
    ui.scrollToTop()
  }
  const open = allClusters.find((c) => c.id === openId)
  if (open) return <ClusterDetail cluster={open} onBack={() => setOpenId(null)} />

  const clusters = allClusters.map((c) => ({ cluster: c, articles: clusterArticles(c, state.mutedSources, articlesById) })).sort(
    (a, b) => new Date(b.articles[0]?.publishedAt ?? 0) - new Date(a.articles[0]?.publishedAt ?? 0),
  )

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 px-4 pt-4 pb-3 backdrop-blur-md">
        <h1 className="font-serif text-2xl leading-none text-ink">Themen</h1>
        <p className="mt-1 text-xs text-muted">
          Ein Ereignis, mehrere Regionen: Vergleiche, wie unterschiedlich berichtet wird.
          {mode === 'live' && ' Live-Cluster entstehen regelbasiert aus gemeinsamen Schlagwörtern (Länder, Personen, Themen) – ohne KI.'}
        </p>
      </header>
      <div className="space-y-4 px-4 py-4">
        {clusters.length === 0 && (
          <p className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">Gerade berichten keine Quellen aus mehreren Regionen über dasselbe Thema. Schau später noch einmal vorbei.</p>
        )}
        {clusters.map(({ cluster, articles }) => {
          const lead = articles[0]
          return (
            <button
              key={cluster.id}
              type="button"
              onClick={() => setOpenId(cluster.id)}
              className="block w-full overflow-hidden rounded-3xl border border-line bg-surface text-left transition-shadow hover:shadow-md"
            >
              {lead && (
                <RegionArt seed={cluster.id} region={SOURCES_BY_ID[lead.sourceId].region} topic={cluster.topic} label={cluster.title} className="aspect-[16/9] w-full" />
              )}
              <div className="space-y-3 p-4">
                <p className="text-sm leading-relaxed text-ink-soft">{cluster.description}</p>
                <CoverageBar articles={articles} />
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-muted uppercase">
                    <Layers className="h-3.5 w-3.5" />
                    {articles.length} Perspektiven · {lead ? formatRelative(lead.publishedAt) : '–'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink">
                    Vergleichen <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
