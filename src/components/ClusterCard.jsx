import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react'
import { SOURCES_BY_ID } from '../data/sources'
import { REGIONS, REGION_ORDER } from '../data/taxonomy'
import ArticleCard from './ArticleCard'
import { RegionDot } from './ui'

/**
 * „Alle Perspektiven": horizontal wischbares Carousel mit Berichten mehrerer Quellen
 * aus verschiedenen Weltregionen zum selben Ereignis.
 */
export default function ClusterCard({ cluster, articles }) {
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)
  const coveredRegions = new Set(articles.map((a) => SOURCES_BY_ID[a.sourceId].region))
  const missing = REGION_ORDER.filter((r) => !coveredRegions.has(r))

  const goTo = (i) => {
    const el = trackRef.current
    if (!el) return
    const clamped = Math.max(0, Math.min(articles.length - 1, i))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: clamped * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' })
    setIndex(clamped)
  }

  const onScroll = () => {
    const el = trackRef.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== index) setIndex(i)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(index - 1)
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface" aria-roledescription="Karussell" aria-label={`Alle Perspektiven: ${cluster.title}`}>
      <div className="border-b border-line px-4 pt-3.5 pb-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
          <Layers className="h-3.5 w-3.5" />
          Alle Perspektiven · {articles.length} Quellen
        </p>
        <h2 className="mt-1 font-serif text-lg leading-snug text-ink">{cluster.title}</h2>

        <div className="no-scrollbar -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4" role="tablist" aria-label="Perspektive wählen">
          {articles.map((a, i) => {
            const region = SOURCES_BY_ID[a.sourceId].region
            const active = i === index
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goTo(i)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  active ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft hover:border-ink/40'
                }`}
              >
                <RegionDot region={region} />
                <span className="font-mono font-semibold">{a.sourceId}</span>
                <span className={active ? 'text-paper/80' : 'text-muted'}>{REGIONS[region].label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="relative">
        <div
          ref={trackRef}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          tabIndex={0}
          className="snap-carousel no-scrollbar flex overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset"
        >
          {articles.map((a, i) => (
            <div key={a.id} className="w-full shrink-0" aria-roledescription="Folie" aria-label={`${i + 1} von ${articles.length}`} aria-hidden={i !== index}>
              <ArticleCard article={a} embedded />
            </div>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-[calc(4rem+(min(100vw,480px)-2rem)*0.375)] flex -translate-y-1/2 justify-between px-2">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Vorherige Perspektive"
            className="pointer-events-auto rounded-full bg-black/35 p-1.5 text-white backdrop-blur-sm transition-opacity disabled:opacity-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            disabled={index === articles.length - 1}
            aria-label="Nächste Perspektive"
            className="pointer-events-auto rounded-full bg-black/35 p-1.5 text-white backdrop-blur-sm transition-opacity disabled:opacity-0"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {articles.map((a, i) => (
            <span
              key={a.id}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-ink' : 'w-1.5 bg-line'}`}
            />
          ))}
        </div>
        <p className="truncate font-mono text-[10px] text-muted uppercase">
          {missing.length ? `Keine Berichte aus: ${missing.map((r) => REGIONS[r].label).join(', ')}` : 'Alle Regionen vertreten'}
        </p>
      </div>
    </section>
  )
}
