import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Layers, Newspaper, User } from 'lucide-react'
import { FilterSheet, FolderSheet, LegalSheet, ReaderSheet, SourceSheet } from './components/Sheets'
import { useStore } from './state/store'
import { useArticleLookup } from './state/data'
import { UIContext } from './state/ui'
import ClustersView from './views/ClustersView'
import FeedView from './views/FeedView'
import ProfileView from './views/ProfileView'
import SavedView from './views/SavedView'

const TABS = [
  { id: 'feed', label: 'Feed', icon: Newspaper },
  { id: 'clusters', label: 'Cluster', icon: Layers },
  { id: 'saved', label: 'Gespeichert', icon: Bookmark },
  { id: 'profile', label: 'Profil', icon: User },
]

export default function App() {
  const { state } = useStore()
  const lookup = useArticleLookup()
  const [tab, setTab] = useState('feed')
  const [readerId, setReaderId] = useState(null)
  const [sourceId, setSourceId] = useState(null)
  const [folderArticleId, setFolderArticleId] = useState(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [legal, setLegal] = useState(null)
  const scrollRef = useRef(null)

  const goTo = useCallback((id) => setTab(id), [])
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tab])

  const ui = useMemo(
    () => ({
      openReader: (article) => setReaderId(article.id),
      openSource: (id) => setSourceId(id),
      openFolders: (article) => setFolderArticleId(article.id),
      openFilters: () => setFiltersOpen(true),
      openLegal: (kind) => setLegal(kind),
      goTo,
      scrollToTop: () => scrollRef.current?.scrollTo({ top: 0 }),
    }),
    [goTo],
  )

  const closeReader = useCallback(() => setReaderId(null), [])
  const closeSource = useCallback(() => setSourceId(null), [])
  const closeFolders = useCallback(() => setFolderArticleId(null), [])
  const closeFilters = useCallback(() => setFiltersOpen(false), [])
  const closeLegal = useCallback(() => setLegal(null), [])

  const savedCount = Object.keys(state.bookmarks).length

  return (
    <UIContext.Provider value={ui}>
      <div className="flex h-full items-center justify-center sm:p-4">
        <div className="relative flex h-full w-full max-w-[480px] flex-col overflow-hidden bg-paper sm:h-[min(920px,calc(100dvh-2rem))] sm:rounded-[2.25rem] sm:border sm:border-line sm:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]">
          <main ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain" id="main">
            {tab === 'feed' && <FeedView />}
            {tab === 'clusters' && <ClustersView />}
            {tab === 'saved' && <SavedView />}
            {tab === 'profile' && <ProfileView />}
          </main>

          <nav className="z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md" aria-label="Hauptnavigation">
            <ul className="grid grid-cols-4">
              {TABS.map((t) => {
                const Icon = t.icon
                const active = tab === t.id
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => (active ? ui.scrollToTop() : setTab(t.id))}
                      aria-current={active ? 'page' : undefined}
                      className={`flex w-full flex-col items-center gap-1 pt-2.5 pb-2 text-[10px] font-medium transition-colors ${active ? 'text-ink' : 'text-muted hover:text-ink-soft'}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.6} />
                      <span>
                        {t.label}
                        {t.id === 'saved' && savedCount > 0 && <span className="ml-1 font-mono text-muted">{savedCount}</span>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <ReaderSheet article={readerId ? lookup(readerId) : null} onClose={closeReader} />
          <SourceSheet sourceId={sourceId} onClose={closeSource} />
          <FolderSheet article={folderArticleId ? lookup(folderArticleId) : null} onClose={closeFolders} />
          <FilterSheet open={filtersOpen} onClose={closeFilters} />
          <LegalSheet kind={legal} onClose={closeLegal} />
        </div>
      </div>
    </UIContext.Provider>
  )
}
