import { Bookmark, BookmarkCheck, CircleCheck, Circle, ExternalLink, FolderPlus, Info, Languages, Lock, LockOpen } from 'lucide-react'
import { SOURCES_BY_ID } from '../data/sources'
import { formatAbsolute, formatRelative } from '../lib/feed'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'
import RegionArt from './RegionArt'
import { RegionTag, SourceBadge } from './ui'

function IconButton({ label, onClick, active, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`rounded-full p-2 transition-colors hover:bg-paper ${active ? 'text-accent' : 'text-ink-soft hover:text-ink'}`}
    >
      {children}
    </button>
  )
}

export function ArticleMeta({ article }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-wide text-muted uppercase">
      <span>{article.language.toUpperCase()}</span>
      <span className="inline-flex items-center gap-1">
        {article.paywalled ? <Lock className="h-3 w-3" /> : <LockOpen className="h-3 w-3" />}
        {!article.paywalled ? 'Frei' : article.demo ? 'Paywall' : 'Evtl. Paywall'}
      </span>
      <time dateTime={article.publishedAt}>{formatAbsolute(article.publishedAt)}</time>
    </div>
  )
}

/**
 * Feed-Karte im Instagram-Stil: Kopf (Quelle), generierte Grafik, Aktionsleiste, Schlagzeile + Teaser.
 * `embedded` = ohne äußeren Rahmen (für das Cluster-Carousel).
 */
export default function ArticleCard({ article, embedded = false, mediaOverlay = null, artLabel }) {
  const { state, dispatch } = useStore()
  const ui = useUI()
  const source = SOURCES_BY_ID[article.sourceId]
  const bookmarked = Boolean(state.bookmarks[article.id])
  const inFolders = state.folders.some((f) => f.articleIds.includes(article.id))
  const isRead = Boolean(state.readLog[article.id])

  const toggleRead = () =>
    isRead ? dispatch({ type: 'unmarkRead', articleId: article.id }) : dispatch({ type: 'logRead', article, via: 'manual' })

  return (
    <article className={embedded ? 'w-full' : 'overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_1px_0_rgba(0,0,0,0.02)]'}>
      <header className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={() => ui.openSource(source.id)} className="rounded-xl" aria-label={`Steckbrief ${source.name}`}>
          <SourceBadge sourceId={source.id} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{source.name}</p>
          <div className="mt-0.5 flex items-center gap-2">
            <RegionTag region={source.region} />
            <time className="font-mono text-[10px] text-muted" dateTime={article.publishedAt} title={formatAbsolute(article.publishedAt)}>
              {formatRelative(article.publishedAt)}
            </time>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleRead}
          aria-pressed={isRead}
          title={isRead ? 'Als ungelesen markieren' : 'Als gelesen markieren'}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] uppercase ${isRead ? 'text-accent' : 'text-muted hover:text-ink'}`}
        >
          {isRead ? <CircleCheck className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
          <span className="hidden min-[380px]:inline">{isRead ? 'Gelesen' : 'Ungelesen'}</span>
        </button>
      </header>

      <RegionArt seed={article.id} region={source.region} topic={article.topic} place={article.place} label={artLabel} className="aspect-[4/3] w-full">
        {mediaOverlay}
      </RegionArt>

      <div className="flex items-center gap-1 px-2 pt-2">
        <button
          type="button"
          onClick={() => ui.openReader(article)}
          className="mr-auto ml-1 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-paper hover:opacity-90"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Original öffnen
        </button>
        <IconButton label={bookmarked ? 'Lesezeichen entfernen' : 'Lesezeichen setzen'} active={bookmarked} onClick={() => dispatch({ type: 'toggleBookmark', article })}>
          {bookmarked ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
        </IconButton>
        <IconButton label="Ordner zuweisen" active={inFolders} onClick={() => ui.openFolders(article)}>
          <FolderPlus className="h-5 w-5" />
        </IconButton>
        <IconButton label="Quellen-Steckbrief" onClick={() => ui.openSource(source.id)}>
          <Info className="h-5 w-5" />
        </IconButton>
      </div>

      <div className="space-y-2 px-4 pt-2 pb-4">
        <h3 className="font-serif text-[1.2rem] leading-snug text-ink">{article.headline}</h3>
        {article.originalHeadline && (
          <p className="text-xs leading-relaxed text-muted">
            <span className="mr-1 font-mono text-[10px] uppercase">Original ({article.language.toUpperCase()}):</span>
            <span className="italic" lang={article.language}>
              {article.originalHeadline}
            </span>
          </p>
        )}
        {article.translatedBy && (
          <p className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] text-accent uppercase">
            <Languages className="h-3 w-3" /> Automatisch übersetzt · {article.translatedBy}
          </p>
        )}
        {article.teaser && <p className="text-sm leading-relaxed text-ink-soft">{article.teaser}</p>}
        <ArticleMeta article={article} />
      </div>
    </article>
  )
}
