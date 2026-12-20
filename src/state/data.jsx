import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ARTICLES, CLUSTERS } from '../data/articles'
import { SOURCES_BY_ID } from '../data/sources'
import { useStore } from './store'
import { STATES_BY_CODE } from '../data/states'

/**
 * Nachrichtendaten. Online lädt die App die Datei ./feeds.json vom selben Server
 * (wird alle ~15 Minuten per GitHub Actions neu erzeugt) – kein Drittanbieter,
 * keine Nutzerdaten in der Anfrage. Ohne feeds.json (z. B. lokal per Doppelklick)
 * werden die fiktiven Beispieldaten angezeigt.
 */

export const REFRESH_MS = 10 * 60 * 1000

const DataContext = createContext(null)

const indexById = (list) => Object.fromEntries(list.map((x) => [x.id, x]))

function sanitizePayload(json) {
  if (!json || !Array.isArray(json.articles)) throw new Error('Ungültiges Format')
  const articles = json.articles
    .filter((a) => a && typeof a.id === 'string' && SOURCES_BY_ID[a.sourceId] && typeof a.headline === 'string' && /^https?:\/\//.test(a.url ?? ''))
    .map(({ translation, ...a }) =>
      // Maschinelle Übersetzung: deutsche Fassung als Schlagzeile, Original bleibt immer sichtbar.
      translation && typeof translation.text === 'string' && translation.text.trim()
        ? { ...a, headline: translation.text.trim(), originalHeadline: a.headline, translatedBy: String(translation.provider ?? 'maschinell') }
        : a,
    )
    .map((a) => (a.scope === 'de' ? { ...a, place: a.state ? (STATES_BY_CODE[a.state]?.name ?? 'Deutschland') : 'Deutschland' } : a))
  const ids = new Set(articles.map((a) => a.id))
  const clusters = (Array.isArray(json.clusters) ? json.clusters : [])
    .map((c) => ({ ...c, articleIds: (c.articleIds ?? []).filter((id) => ids.has(id)) }))
    .filter((c) => typeof c.id === 'string' && c.articleIds.length >= 2)
  return { articles, clusters, generatedAt: json.generatedAt ?? null, sources: Array.isArray(json.sources) ? json.sources : [] }
}

export function DataProvider({ children }) {
  const [data, setData] = useState({ mode: 'loading', articles: ARTICLES, clusters: CLUSTERS, generatedAt: null, sources: [] })
  const [refreshing, setRefreshing] = useState(false)
  const [lastChecked, setLastChecked] = useState(null)
  const lastCheckedRef = useRef(0)

  const refresh = useCallback(async () => {
    if (window.location.protocol === 'file:') {
      setData((d) => (d.mode === 'loading' ? { ...d, mode: 'demo' } : d))
      return
    }
    setRefreshing(true)
    try {
      const res = await fetch(`./feeds.json?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const payload = sanitizePayload(await res.json())
      if (!payload.articles.length) throw new Error('Leer')
      setData({ mode: 'live', ...payload })
    } catch {
      setData((d) => (d.mode === 'loading' ? { ...d, mode: 'demo' } : d))
    } finally {
      lastCheckedRef.current = Date.now()
      setLastChecked(new Date().toISOString())
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheckedRef.current > 5 * 60 * 1000) refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  const value = useMemo(
    () => ({
      ...data,
      articlesById: indexById(data.articles),
      clustersById: indexById(data.clusters),
      refresh,
      refreshing,
      lastChecked,
    }),
    [data, refresh, refreshing, lastChecked],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData muss innerhalb von <DataProvider> verwendet werden')
  return ctx
}

/** Findet einen Artikel im aktuellen Feed oder – falls er dort nicht mehr ist – in der lokalen Lesezeichen-Kopie. */
// eslint-disable-next-line react-refresh/only-export-components
export function useArticleLookup() {
  const { articlesById } = useData()
  const { state } = useStore()
  return useCallback((id) => articlesById[id] ?? state.savedArticles[id] ?? null, [articlesById, state.savedArticles])
}
