import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'
import { SOURCES, SOURCES_BY_ID } from '../data/sources'
import { REGION_ORDER } from '../data/taxonomy'
import { STATES_BY_CODE } from '../data/states'

/**
 * Zentrale State-Verwaltung. Alle Nutzerdaten liegen ausschließlich lokal
 * in localStorage unter STORAGE_KEY. Es gibt kein Backend und keine Übertragung.
 *
 * @typedef {import('../data/types').UserState} UserState
 */

export const STORAGE_KEY = 'news_app_state_v1'
export const SCHEMA_VERSION = 1

const uid = () => `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

/** @returns {UserState} */
export function createDefaultState() {
  const now = new Date().toISOString()
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    bookmarks: {},
    savedArticles: {},
    folders: [
      { id: 'f-geopolitik', name: 'Geopolitik', createdAt: now, articleIds: [] },
      { id: 'f-wirtschaft', name: 'Wirtschaft', createdAt: now, articleIds: [] },
    ],
    followedSources: ['TS', 'DW', 'FAZ', 'GUA', 'NPR', 'SCMP', 'AJE', 'UN'],
    mutedSources: [],
    filters: {
      regions: [],
      language: 'all',
      freeOnly: false,
      regionBalance: false,
      followedOnly: false,
      mode: 'world',
      states: [],
    },
    readLog: {},
    settings: {
      theme: 'light',
    },
  }
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const strArray = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [])

/**
 * Prüft und bereinigt einen geladenen/importierten Zustand gegen das Schema.
 * Unbekannte Felder werden verworfen, fehlende mit Defaults aufgefüllt.
 * @returns {UserState}
 */
export function sanitizeState(raw) {
  const base = createDefaultState()
  if (!isObj(raw)) return base
  const knownSource = (id) => Boolean(SOURCES_BY_ID[id])

  const bookmarks = {}
  if (isObj(raw.bookmarks)) {
    for (const [id, at] of Object.entries(raw.bookmarks)) {
      if (typeof at === 'string') bookmarks[id] = at
    }
  }

  const savedArticles = {}
  if (isObj(raw.savedArticles)) {
    for (const [id, a] of Object.entries(raw.savedArticles)) {
      const clean = sanitizeArticle(a)
      if (clean && clean.id === id) savedArticles[id] = clean
    }
  }

  const folders = Array.isArray(raw.folders)
    ? raw.folders
        .filter((f) => isObj(f) && typeof f.id === 'string' && typeof f.name === 'string')
        .map((f) => ({
          id: f.id,
          name: f.name.slice(0, 40),
          createdAt: typeof f.createdAt === 'string' ? f.createdAt : base.createdAt,
          articleIds: [...new Set(strArray(f.articleIds))],
        }))
    : base.folders

  const readLog = {}
  if (isObj(raw.readLog)) {
    for (const [id, e] of Object.entries(raw.readLog)) {
      if (isObj(e) && typeof e.firstAt === 'string' && REGION_ORDER.includes(e.region)) {
        readLog[id] = {
          sourceId: String(e.sourceId),
          region: e.region,
          firstAt: e.firstAt,
          lastAt: typeof e.lastAt === 'string' ? e.lastAt : e.firstAt,
          count: Number.isFinite(e.count) ? e.count : 1,
          via: e.via === 'manual' ? 'manual' : 'reader',
        }
      }
    }
  }

  const f = isObj(raw.filters) ? raw.filters : {}
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : base.createdAt,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
    bookmarks,
    savedArticles,
    folders,
    followedSources: Array.isArray(raw.followedSources) ? strArray(raw.followedSources).filter(knownSource) : base.followedSources,
    mutedSources: strArray(raw.mutedSources).filter(knownSource),
    filters: {
      regions: strArray(f.regions).filter((r) => REGION_ORDER.includes(r)),
      language: ['all', 'de', 'en'].includes(f.language) ? f.language : 'all',
      freeOnly: Boolean(f.freeOnly),
      regionBalance: Boolean(f.regionBalance),
      followedOnly: Boolean(f.followedOnly),
      mode: f.mode === 'germany' ? 'germany' : 'world',
      states: strArray(f.states).filter((c) => c === 'DE' || STATES_BY_CODE[c]),
    },
    readLog,
    settings: {
      theme: isObj(raw.settings) && raw.settings.theme === 'dark' ? 'dark' : 'light',
    },
  }
}

/** Lokale Kopie der erlaubten Metadaten eines gespeicherten Artikels (bleibt erhalten, auch wenn er aus dem Feed fällt). */
function sanitizeArticle(a) {
  if (!isObj(a) || typeof a.id !== 'string' || !SOURCES_BY_ID[a.sourceId]) return null
  if (typeof a.headline !== 'string' || typeof a.url !== 'string' || !/^https?:\/\//.test(a.url)) return null
  return {
    id: a.id,
    sourceId: a.sourceId,
    clusterId: null,
    headline: a.headline.slice(0, 300),
    ...(typeof a.originalHeadline === 'string' ? { originalHeadline: a.originalHeadline.slice(0, 300) } : {}),
    ...(typeof a.translatedBy === 'string' ? { translatedBy: a.translatedBy.slice(0, 40) } : {}),
    teaser: typeof a.teaser === 'string' ? a.teaser.slice(0, 300) : '',
    publishedAt: typeof a.publishedAt === 'string' ? a.publishedAt : new Date(0).toISOString(),
    url: a.url,
    topic: typeof a.topic === 'string' ? a.topic : 'politics',
    language: typeof a.language === 'string' ? a.language : 'en',
    paywalled: Boolean(a.paywalled),
    ...(typeof a.place === 'string' ? { place: a.place } : {}),
    ...(a.demo ? { demo: true } : {}),
  }
}

const withSaved = (state, article) => {
  const clean = sanitizeArticle(article)
  return clean ? { ...state.savedArticles, [clean.id]: clean } : state.savedArticles
}

function loadState() {
  try {
    const json = window.localStorage.getItem(STORAGE_KEY)
    return json ? sanitizeState(JSON.parse(json)) : createDefaultState()
  } catch {
    return createDefaultState()
  }
}

const toggleIn = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

function reducer(state, action) {
  const now = new Date().toISOString()
  switch (action.type) {
    case 'toggleBookmark': {
      const id = action.article.id
      const bookmarks = { ...state.bookmarks }
      let folders = state.folders
      let savedArticles = state.savedArticles
      if (bookmarks[id]) {
        delete bookmarks[id]
        savedArticles = { ...savedArticles }
        delete savedArticles[id]
        // Entfernt das Lesezeichen auch aus allen Ordnern.
        folders = folders.map((f) => ({ ...f, articleIds: f.articleIds.filter((x) => x !== id) }))
      } else {
        bookmarks[id] = now
        savedArticles = withSaved(state, action.article)
      }
      return { ...state, bookmarks, folders, savedArticles }
    }
    case 'toggleInFolder': {
      const id = action.article.id
      const folders = state.folders.map((f) => (f.id === action.folderId ? { ...f, articleIds: toggleIn(f.articleIds, id) } : f))
      // Wer einem Ordner zuweist, speichert implizit auch ein Lesezeichen.
      const bookmarks = state.bookmarks[id] ? state.bookmarks : { ...state.bookmarks, [id]: now }
      return { ...state, folders, bookmarks, savedArticles: withSaved(state, action.article) }
    }
    case 'createFolder': {
      const name = action.name.trim().slice(0, 40)
      if (!name) return state
      const article = action.article
      const folder = { id: uid(), name, createdAt: now, articleIds: article ? [article.id] : [] }
      if (!article) return { ...state, folders: [...state.folders, folder] }
      const bookmarks = state.bookmarks[article.id] ? state.bookmarks : { ...state.bookmarks, [article.id]: now }
      return { ...state, folders: [...state.folders, folder], bookmarks, savedArticles: withSaved(state, article) }
    }
    case 'renameFolder': {
      const name = action.name.trim().slice(0, 40)
      if (!name) return state
      return { ...state, folders: state.folders.map((f) => (f.id === action.folderId ? { ...f, name } : f)) }
    }
    case 'deleteFolder':
      return { ...state, folders: state.folders.filter((f) => f.id !== action.folderId) }
    case 'toggleFollow':
      return {
        ...state,
        followedSources: toggleIn(state.followedSources, action.sourceId),
        mutedSources: state.mutedSources.filter((id) => id !== action.sourceId),
      }
    case 'toggleMute':
      return {
        ...state,
        mutedSources: toggleIn(state.mutedSources, action.sourceId),
        followedSources: state.followedSources.filter((id) => id !== action.sourceId),
      }
    case 'setFilter':
      return { ...state, filters: { ...state.filters, [action.key]: action.value } }
    case 'toggleStateFilter':
      return { ...state, filters: { ...state.filters, states: toggleIn(state.filters.states, action.code) } }
    case 'toggleRegionFilter':
      return { ...state, filters: { ...state.filters, regions: toggleIn(state.filters.regions, action.region) } }
    case 'resetFilters':
      // Der gewählte Modus (Welt/Deutschland) bleibt beim Zurücksetzen erhalten.
      return { ...state, filters: { ...createDefaultState().filters, mode: state.filters.mode } }
    case 'logRead': {
      const prev = state.readLog[action.article.id]
      const source = SOURCES_BY_ID[action.article.sourceId]
      const entry = prev
        ? { ...prev, lastAt: now, count: prev.count + 1, via: prev.via === 'reader' ? 'reader' : action.via }
        : { sourceId: source.id, region: source.region, firstAt: now, lastAt: now, count: 1, via: action.via }
      return { ...state, readLog: { ...state.readLog, [action.article.id]: entry } }
    }
    case 'unmarkRead': {
      const readLog = { ...state.readLog }
      delete readLog[action.articleId]
      return { ...state, readLog }
    }
    case 'clearReadLog':
      return { ...state, readLog: {} }
    case 'setTheme':
      return { ...state, settings: { ...state.settings, theme: action.theme } }
    case 'replaceState':
      return sanitizeState(action.state)
    case 'reset':
      return createDefaultState()
    default:
      return state
  }
}

function persistingReducer(state, action) {
  const next = reducer(state, action)
  if (next === state) return next
  return { ...next, updatedAt: new Date().toISOString() }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, rawDispatch] = useReducer(
    (s, a) => (a.type === 'externalSync' ? a.state : persistingReducer(s, a)),
    undefined,
    loadState,
  )

  // Automatische Synchronisation in localStorage.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Speicher voll oder deaktiviert (z. B. privater Modus) – App bleibt nutzbar, nur ohne Persistenz.
    }
  }, [state])

  // Synchronisation zwischen mehreren offenen Tabs.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return
      try {
        rawDispatch({ type: 'externalSync', state: e.newValue ? sanitizeState(JSON.parse(e.newValue)) : createDefaultState() })
      } catch {
        // Ungültige Daten aus anderem Tab ignorieren.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Theme anwenden.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.settings.theme === 'dark' ? '#141821' : '#f4f1ea')
  }, [state.settings.theme])

  const dispatch = useCallback((action) => rawDispatch(action), [])
  const value = useMemo(() => ({ state, dispatch }), [state, dispatch])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore muss innerhalb von <StoreProvider> verwendet werden')
  return ctx
}

export const ALL_SOURCE_IDS = SOURCES.map((s) => s.id)
