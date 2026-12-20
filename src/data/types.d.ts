/**
 * Datenmodell von Perspektiv (Local-First News-Prototyp).
 * Die App ist in JavaScript geschrieben; diese Datei dokumentiert die Strukturen
 * und wird von Editoren für Autovervollständigung via JSDoc genutzt.
 */

export type RegionId = 'europe' | 'northamerica' | 'asia' | 'mideast' | 'global'
export type LanguageCode = 'de' | 'en' | 'fr'
export type PaywallStatus = 'free' | 'metered' | 'freemium' | 'hard'
export type TopicId = 'climate' | 'ocean' | 'economy' | 'tech' | 'diplomacy' | 'security' | 'politics'

/** Faktischer Quellen-Steckbrief. Kein Logo – nur typografisches Kürzel. */
export interface Source {
  id: string // Kürzel, zugleich Badge-Text, z. B. "FAZ"
  name: string // offizieller Name
  country: string // Herkunftsland
  region: RegionId // Weltregion (bestimmt die Perspektiven-Codierung)
  languages: LanguageCode[] // Sprachraum
  ownershipType: string // Kategorie, z. B. "Stiftung", "Öffentlich-rechtlich"
  ownership: string // Eigentümerstruktur in einem Satz
  founded: number // Gründungsjahr
  paywall: PaywallStatus
  homepage: string
  feed?: string // offizieller RSS-/Atom-Feed
  foundedNote?: string
}

/** Erlaubte Metadaten eines Artikels – keine Volltexte, keine Bilder. */
export interface Article {
  id: string
  sourceId: string
  clusterId: string | null
  headline: string // Schlagzeile (deutsch)
  originalHeadline?: string // Original-Schlagzeile, falls nicht deutsch
  teaser: string // max. 1–2 Sätze
  publishedAt: string // ISO-8601
  url: string // Link zum Original
  topic: TopicId
  language: LanguageCode
  paywalled: boolean // Artikel hinter Bezahlschranke?
  place?: string // Ort des Geschehens (Label in der Grafik)
  demo?: boolean // fiktive Beispielmeldung
}

/** Mehrere Quellen aus unterschiedlichen Regionen berichten über dasselbe Ereignis. */
export interface TopicCluster {
  id: string
  title: string
  description: string // eigene, neutrale Einordnung des Themas (keine KI-Zusammenfassung)
  topic: TopicId
  keywords?: string[] // gemeinsame Schlagwörter (Live-Clustering)
  articleIds: string[]
}

export interface Folder {
  id: string
  name: string
  createdAt: string
  articleIds: string[]
}

export interface ReadEntry {
  sourceId: string
  region: RegionId
  firstAt: string
  lastAt: string
  count: number
  via: 'reader' | 'manual'
}

/** Kompletter Nutzerzustand – liegt ausschließlich in localStorage["news_app_state_v1"]. */
export interface UserState {
  schemaVersion: 1
  createdAt: string
  updatedAt: string
  bookmarks: Record<string, string> // articleId -> savedAt (ISO)
  savedArticles: Record<string, Article> // lokale Kopie der Metadaten gespeicherter Artikel
  folders: Folder[]
  followedSources: string[]
  mutedSources: string[]
  filters: {
    regions: RegionId[] // leer = alle
    language: 'all' | 'de' | 'en'
    freeOnly: boolean
    regionBalance: boolean
    followedOnly: boolean
  }
  readLog: Record<string, ReadEntry> // articleId -> Eintrag
  settings: {
    theme: 'light' | 'dark'
  }
}
