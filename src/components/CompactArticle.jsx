import { Bookmark, BookmarkCheck, CircleCheck, ExternalLink, Info } from 'lucide-react'
import { SOURCES_BY_ID } from '../data/sources'
import { formatAbsolute, formatRelative } from '../lib/feed'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'
import { RegionTag, SourceBadge } from './ui'

/** Kompakte Listenzeile für Gespeichert-Ansicht und Cluster-Vergleich. */
export default function CompactArticle({ article, showRegion = true, trailing }) {
  const { state, dispatch } = useStore()
  const ui = useUI()
  const source = SOURCES_BY_ID[article.sourceId]
  const bookmarked = Boolean(state.bookmarks[article.id])
  const isRead = Boolean(state.readLog[article.id])

  return (
    <article className="rounded-2xl border border-line bg-surface p-3.5">
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => ui.openSource(source.id)} aria-label={`Steckbrief ${source.name}`}>
          <SourceBadge sourceId={source.id} size="sm" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-xs font-semibold text-ink">{source.name}</span>
            {showRegion && <RegionTag region={source.region} />}
            {isRead && <CircleCheck className="h-3.5 w-3.5 text-accent" aria-label="Gelesen" />}
          </div>
          <h3 className="mt-1 font-serif text-[1.02rem] leading-snug text-ink">{article.headline}</h3>
          {article.originalHeadline && (
            <p className="mt-0.5 text-[11px] text-muted italic" lang={article.language}>
              {article.translatedBy ? `Original: ${article.originalHeadline}` : article.originalHeadline}
            </p>
          )}
          {article.teaser && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">{article.teaser}</p>}
          <div className="mt-2 flex items-center gap-1">
            <time className="mr-auto font-mono text-[10px] text-muted" dateTime={article.publishedAt} title={formatAbsolute(article.publishedAt)}>
              {formatRelative(article.publishedAt)} · {!article.paywalled ? 'Frei' : article.demo ? 'Paywall' : 'Evtl. Paywall'}
            </time>
            {trailing}
            <button type="button" onClick={() => ui.openReader(article)} className="rounded-full p-1.5 text-ink-soft hover:bg-paper hover:text-ink" aria-label="Original öffnen" title="Original öffnen">
              <ExternalLink className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'toggleBookmark', article })}
              className={`rounded-full p-1.5 hover:bg-paper ${bookmarked ? 'text-accent' : 'text-ink-soft hover:text-ink'}`}
              aria-label={bookmarked ? 'Lesezeichen entfernen' : 'Lesezeichen setzen'}
              aria-pressed={bookmarked}
            >
              {bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => ui.openSource(source.id)} className="rounded-full p-1.5 text-ink-soft hover:bg-paper hover:text-ink" aria-label="Quellen-Steckbrief">
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
