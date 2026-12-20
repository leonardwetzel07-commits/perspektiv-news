# Perspektiv – Local-First News-Prototyp

Ein interaktiver Prototyp einer News-App im Instagram-Feed-Stil: weltpolitische Themen aus mehreren Regionen nebeneinander, ruhiges Editorial-Design und maximaler Datenschutz. Es gibt kein Backend, kein Konto und kein Tracking.

> Alle Meldungen im Prototyp sind **fiktive Beispieldaten**. Links führen auf die Startseite der jeweiligen Quelle.

---

## 1. Starten

**Ohne Installation:** Öffne `standalone/index.html` per Doppelklick im Browser. Die Datei enthält die komplette App (React, Tailwind, Icons) und lädt nichts aus dem Internet.

**Entwicklung** (Node.js ≥ 20):

```bash
npm install
npm run dev                # Dev-Server auf http://localhost:5173
npm run build              # klassischer Build nach dist/
npm run build:standalone   # eine einzige Datei nach standalone/index.html
```

Tech-Stack: React 19, Tailwind CSS 4, lucide-react, Vite. Es werden keine Web-Fonts von Drittanbietern geladen, nur System-Schriften.

### Online-Version mit echten Nachrichten (Cloudflare Pages, passwortgeschützt)

Der Workflow `.github/workflows/update-and-deploy.yml` läuft alle 15 Minuten (GitHub startet geplante Läufe oft mit einigen Minuten Verspätung). Bei jedem Lauf passiert Folgendes:

1. `scripts/fetch-feeds.mjs` ruft die offiziellen RSS-/Atom-Feeds aller Quellen ab (`feed` in `src/data/sources.js`).
2. Übernommen werden nur Schlagzeile, Datum, Link und ein Teaser von höchstens einem Satz bzw. 160 Zeichen. Volltexte, Bilder und Autoren werden verworfen. Berücksichtigt werden nur Meldungen der letzten 48 Stunden, höchstens 20 pro Quelle.
3. Ein regelbasiertes Clustering (`scripts/lib/normalize.mjs`) gruppiert Meldungen, die mindestens zwei Schlagwörter teilen, etwa Länder, Personen oder Themen (DE/EN/FR). Dafür müssen die Quellen aus mindestens zwei Weltregionen kommen. Es gibt keine KI und keine Zusammenfassungen.
4. Das Ergebnis landet als `feeds.json` neben der App, und die Seite wird auf Cloudflare Pages veröffentlicht. Den Zugang schützt Cloudflare Access: Nur freigegebene E-Mail-Adressen kommen per Einmal-Code hinein.

**Nur Schlagzeilen:** Teaser werden zwar intern für Themen und Clustering gelesen, aber standardmäßig nicht veröffentlicht (Leistungsschutzrecht). Mit der Umgebungsvariable `INCLUDE_TEASER=true` lassen sie sich wieder einschalten (ein Satz, max. 160 Zeichen).

**Übersetzung (DeepL):** Fremdsprachige Schlagzeilen werden mit der DeepL API ins Deutsche übersetzt (`scripts/lib/translate.mjs`). Die App zeigt die deutsche Fassung, das Original direkt darunter und den Hinweis „Automatisch übersetzt · DeepL“. Bereits übersetzte Schlagzeilen werden aus der zuletzt veröffentlichten `feeds.json` übernommen, daher verbraucht jeder Lauf nur Kontingent für neue Meldungen. Eine Plausibilitätsprüfung verwirft leere oder auffällig abweichende Übersetzungen, zum Beispiel wenn Zahlen fehlen. Ohne Schlüssel oder wenn das Kontingent erschöpft ist, bleibt die Originalschlagzeile stehen. Einrichtung: Unter *Settings → Secrets and variables → Actions* ein Secret `DEEPL_API_KEY` anlegen.

**Deutschland-Modus:** Mit dem Schalter „Welt | Deutschland“ zeigt der Feed nur Inlandsnachrichten (tagesschau Inland, FAZ Inland) und Regionalnachrichten der ARD-Landesrundfunkanstalten über tagesschau.de. Filtern lässt sich nach „Bundesweit“ oder nach den 16 Bundesländern.

Die App lädt `feeds.json` vom selben Server, prüft sie beim Öffnen und danach alle 10 Minuten. Ohne `feeds.json` (lokal per Doppelklick) zeigt sie die fiktiven Beispieldaten. Lesezeichen speichern eine lokale Kopie der Metadaten, damit sie erhalten bleiben, wenn die Meldung aus dem Feed fällt.

Lokal testen: `npm run fetch-feeds && npm run dev`

Einrichtung (Reihenfolge beachten, damit die Seite nie ungeschützt online ist):
1. Kostenloses Cloudflare-Konto anlegen.
2. *My Profile → API Tokens → Create Token*: eigenes Token mit **Account → Cloudflare Pages → Edit**. Account-ID aus der Dashboard-Übersicht kopieren.
3. Im GitHub-Repo unter *Settings → Secrets and variables → Actions* die Secrets `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` anlegen. Der nächste Lauf legt das Pages-Projekt an, veröffentlicht aber noch nichts.
4. In Cloudflare unter *Workers & Pages* die Adresse des Projekts ablesen (meist `perspektiv-news.pages.dev`). Dann *Zero Trust → Access → Applications → Add → Self-hosted*: diese Domain eintragen, Policy „Allow“ mit den erlaubten E-Mail-Adressen (Login per One-time PIN).
5. Im GitHub-Repo die Variable `CF_ACCESS_READY` = `true` anlegen. Ab jetzt wird veröffentlicht.

Hinweis: GitHub pausiert geplante Workflows in öffentlichen Repos nach 60 Tagen ohne Commit. Ein Klick auf „Enable workflow“ aktiviert sie wieder.

Die Seite ist zusätzlich per `robots.txt` und `noindex` für Suchmaschinen gesperrt. Solange sie nur einem geschlossenen Kreis zugänglich ist, entfällt die Impressumspflicht. **Vor einer öffentlichen Veröffentlichung** braucht es ein vollständiges Impressum und eine Prüfung der Nutzungsbedingungen der einzelnen RSS-Feeds.

---

## 2. Projektstruktur

```
scripts/
├── fetch-feeds.mjs           RSS abrufen → public/feeds.json
└── lib/normalize.mjs         Feldreduktion, Teaser, Themen, Clustering
.github/workflows/            Zeitplan + Deployment auf Cloudflare Pages
src/
├── main.jsx                  Einstieg, StoreProvider
├── App.jsx                   App-Rahmen (max. 480 px), Bottom-Navigation, globale Sheets
├── index.css                 Tailwind, Theme-Variablen (Hell / Gedämpft), Animationen
├── data/
│   ├── types.d.ts            TypeScript-Interfaces des Datenmodells
│   ├── taxonomy.js           Regionen (Farbcodierung), Themenfelder, Labels
│   ├── sources.js            13 Quellen mit Steckbrief und offiziellem RSS-Feed
│   └── articles.js           5 Themen-Cluster + Einzelmeldungen (Mock)
├── state/
│   ├── store.jsx             zentraler Reducer, Schema-Validierung, localStorage-Sync
│   ├── data.jsx              lädt feeds.json (Live) bzw. Beispieldaten, Aktualisierung alle 10 Min.
│   └── ui.jsx                Kontext für Sheets (Reader, Steckbrief, Ordner, Filter, Recht)
├── lib/feed.js               Filter, Cluster-Gruppierung, Regions-Balance, Statistik, Zeitformat
├── components/
│   ├── ArticleCard.jsx       Feed-Karte (Kopf, Grafik, Aktionsleiste, Schlagzeile, Teaser)
│   ├── ClusterCard.jsx       „Alle Perspektiven“-Carousel (Wischen, Pfeile, Dots, Regions-Chips)
│   ├── RegionArt.jsx         generierte SVG-Grafik statt Pressefoto
│   ├── CompactArticle.jsx    Listenzeile für Gespeichert und Cluster-Vergleich
│   ├── Sheets.jsx            Reader, Steckbrief, Ordner, Filter, Impressum/Datenschutz
│   ├── FilterControls.jsx    Regionen, Sprache, Paywall, gefolgte Quellen, Regions-Balance
│   ├── Charts.jsx            Donut (Regionen) + Wochenbalken
│   └── ui.jsx                Badge, Chips, Toggle, Segmented, Sheet
└── views/
    ├── FeedView.jsx          Tab „Feed“
    ├── ClustersView.jsx      Tab „Cluster“ (Übersicht + Vergleich nach Region)
    ├── SavedView.jsx         Tab „Gespeichert“ (Lesezeichen & Ordner)
    └── ProfileView.jsx       Tab „Profil“ (Statistik, Filter, Quellen, Daten, Recht)
```

---

## 3. Datenmodell

Vollständig in `src/data/types.d.ts`. Kurzfassung:

```ts
type RegionId = 'europe' | 'northamerica' | 'asia' | 'mideast' | 'global'

interface Source {
  id: string               // Kürzel = Badge-Text, z. B. "FAZ"
  name: string             // offizieller Name
  country: string
  region: RegionId
  languages: ('de' | 'en' | 'fr')[]
  ownershipType: string    // "Stiftung", "Öffentlich-rechtlich", "Aktiengesellschaft" …
  ownership: string
  founded: number
  paywall: 'free' | 'metered' | 'freemium' | 'hard'
  homepage: string
}

interface Article {        // nur erlaubte Metadaten
  id: string
  sourceId: string
  clusterId: string | null
  headline: string
  originalHeadline?: string
  teaser: string           // max. 1–2 Sätze
  publishedAt: string      // ISO-8601
  url: string
  topic: TopicId
  language: 'de' | 'en' | 'fr'
  paywalled: boolean
  place?: string
}

interface TopicCluster {
  id: string
  title: string
  description: string      // eigene neutrale Einordnung, keine KI-Zusammenfassung
  topic: TopicId
  articleIds: string[]
}

interface UserState {      // localStorage["news_app_state_v1"]
  schemaVersion: 1
  createdAt: string
  updatedAt: string
  bookmarks: Record<string, string>          // articleId -> savedAt
  savedArticles: Record<string, Article>     // lokale Kopie gespeicherter Artikel-Metadaten
  folders: { id: string; name: string; createdAt: string; articleIds: string[] }[]
  followedSources: string[]
  mutedSources: string[]
  filters: { regions: RegionId[]; language: 'all' | 'de' | 'en'; freeOnly: boolean; regionBalance: boolean; followedOnly: boolean }
  readLog: Record<string, { sourceId: string; region: RegionId; firstAt: string; lastAt: string; count: number; via: 'reader' | 'manual' }>
  settings: { theme: 'light' | 'dark' }
}
```

Beispiel eines gespeicherten Zustands:

```json
{
  "schemaVersion": 1,
  "createdAt": "2026-12-20T12:00:00.000Z",
  "updatedAt": "2026-12-20T12:05:00.000Z",
  "bookmarks": { "a-cf-aje": "2026-12-20T12:03:00.000Z" },
  "folders": [{ "id": "f-geopolitik", "name": "Geopolitik", "createdAt": "2026-12-20T12:00:00.000Z", "articleIds": ["a-cf-aje"] }],
  "followedSources": ["FAZ", "DW", "NZZ", "REU", "AP", "SCMP", "AJE"],
  "mutedSources": [],
  "filters": { "regions": [], "language": "all", "freeOnly": false, "regionBalance": true, "followedOnly": false },
  "readLog": { "a-cf-aje": { "sourceId": "AJE", "region": "mideast", "firstAt": "2026-12-20T12:02:00.000Z", "lastAt": "2026-12-20T12:02:00.000Z", "count": 1, "via": "reader" } },
  "settings": { "theme": "light" }
}
```

Beim Laden und beim Import läuft `sanitizeState()`: unbekannte Felder werden verworfen, fehlende mit Standardwerten aufgefüllt. Mehrere offene Tabs bleiben über das `storage`-Event synchron.

---

## 4. Wie die Leitplanken umgesetzt sind

| Anforderung | Umsetzung |
|---|---|
| Urheberrecht / Leistungsschutzrecht | Nur Quellenname, Kürzel, Schlagzeile, Datum, Teaser (1–2 Sätze) und Link. Kein Scraping, keine Volltexte, keine Fremdbilder. |
| Markenrecht | Keine Logos. Alle Quellen haben dasselbe neutrale Monogramm-Badge (Monospace-Kürzel). |
| Bildersatz | `RegionArt.jsx` erzeugt SVG-Verläufe: Farbe = Weltregion, Muster + Icon = Themenfeld. Jede Karte erhält eine stabile Variante. |
| Local-First / DSGVO | Kein Backend, keine Cookies, keine Analytics, keine externen Fonts. `localStorage` mit Export, Import und Reset. Externe Links mit `noopener noreferrer` und ohne Referrer. |
| Transparenz | Feed chronologisch (neueste zuerst). Die Regions-Balance ist eine erklärte, deterministische Umsortierung, die nur auf Wunsch aktiv ist. |
| Ausgeschlossen | Keine Kommentare, keine Likes oder Zähler, keine KI-Zusammenfassungen, keine Benachrichtigungs-Badges. |

**Regions-Balance:** Es wird immer der neueste Eintrag gewählt, dessen Region sich von der des vorherigen unterscheidet. Innerhalb einer Region bleibt die Reihenfolge chronologisch. Cluster-Karten zählen als eigene Gruppe („mehrere Regionen“).

---

## 5. Echte RSS-/Atom-Feeds über einen datenschutzfreundlichen Proxy anbinden

Browser können fremde Feeds wegen CORS meist nicht direkt laden. Außerdem soll der Verlag nicht die IP-Adresse jedes Nutzers sehen. Dafür eignet sich ein kleiner, zustandsloser Proxy, der Feeds abruft, auf die erlaubten Felder reduziert und gecacht ausliefert.

### Architektur

```
Browser (Perspektiv)  ──GET /feeds.json──▶  Feed-Proxy (z. B. Cloudflare Worker, Hetzner-VPS, Deno Deploy EU)
                                               │  alle 10–15 Min. per Cron
                                               ▼
                                       RSS/Atom der Verlage (offizielle, öffentlich angebotene Feeds)
```

### Regeln für den Proxy

1. **Nur offizielle Feeds** verwenden, die der Verlag selbst anbietet. Die Nutzungsbedingungen pro Quelle prüfen und am besten eine schriftliche Erlaubnis einholen. Feeds nicht scrapen.
2. **Felder reduzieren:** Übernehmen nur `title`, `link`, `pubDate`/`updated` und eine auf ca. 200 Zeichen bzw. 1–2 Sätze gekürzte `description`, aus der HTML entfernt wurde. `content:encoded`, Bilder (`enclosure`, `media:*`) und Autorendaten verwerfen.
3. **Kein Nutzer-Tracking:** Keine Cookies, keine Logs mit IP-Adressen (oder nur gekürzt bzw. kurz aufbewahrt), keine Query-Parameter mit Nutzerbezug. Der Browser fragt nur ein gemeinsames `feeds.json` ab, das für alle gleich ist. Filter wendet die App lokal an, damit der Server keine Interessen erfährt.
4. **Caching:** `Cache-Control: public, max-age=600`. Der Proxy ruft Verlage zeitgesteuert ab, nicht pro Nutzeranfrage. Das schont die Verlage, und deren Server sehen keine Endnutzer.
5. **Hosting in der EU**, Auftragsverarbeitungsvertrag (AVV) mit dem Hoster und ein Eintrag in der Datenschutzerklärung.
6. **CORS** nur für die eigene App-Domain freigeben. Strenge CSP in der App, z. B. `connect-src https://proxy.example.eu`.

### Minimaler Proxy (Node.js, ohne Abhängigkeiten außer `fast-xml-parser`)

```js
// proxy.mjs – zeitgesteuert Feeds holen, normalisieren, als /feeds.json ausliefern
import http from 'node:http'
import { XMLParser } from 'fast-xml-parser'

const FEEDS = [
  { sourceId: 'DW', url: 'https://rss.dw.com/rdf/rss-de-all', language: 'de' },
  // weitere offizielle Feeds hier eintragen (Nutzungsbedingungen prüfen!)
]
const parser = new XMLParser({ ignoreAttributes: false })
let cache = { generatedAt: null, articles: [] }

const stripHtml = (s = '') => String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
const teaser = (s) => {
  const sentences = stripHtml(s).match(/[^.!?]+[.!?]+/g) ?? [stripHtml(s)]
  return sentences.slice(0, 2).join(' ').slice(0, 220)
}

async function refresh() {
  const all = []
  for (const f of FEEDS) {
    try {
      const xml = await (await fetch(f.url, { headers: { 'User-Agent': 'PerspektivFeedProxy/1.0' } })).text()
      const doc = parser.parse(xml)
      const items = doc.rss?.channel?.item ?? doc['rdf:RDF']?.item ?? doc.feed?.entry ?? []
      for (const it of [].concat(items).slice(0, 20)) {
        const link = typeof it.link === 'string' ? it.link : it.link?.['@_href']
        all.push({
          id: `${f.sourceId}-${Buffer.from(link).toString('base64url').slice(-16)}`,
          sourceId: f.sourceId,
          clusterId: null,
          headline: stripHtml(it.title),
          teaser: teaser(it.description ?? it.summary),
          publishedAt: new Date(it.pubDate ?? it['dc:date'] ?? it.updated).toISOString(),
          url: link,
          language: f.language,
          paywalled: false,
          topic: 'politics',
        })
      }
    } catch (e) {
      console.error('Feed fehlgeschlagen:', f.sourceId, e.message) // keine Nutzerdaten im Log
    }
  }
  cache = { generatedAt: new Date().toISOString(), articles: all }
}

await refresh()
setInterval(refresh, 15 * 60 * 1000)

http.createServer((req, res) => {
  if (req.url !== '/feeds.json') return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=600',
    'Access-Control-Allow-Origin': 'https://deine-app.example.eu',
  })
  res.end(JSON.stringify(cache))
}).listen(8787)
```

### Anbindung in der App

1. In `src/data/articles.js` die Mock-Daten durch einen Loader ersetzen, z. B. `const res = await fetch('https://proxy.example.eu/feeds.json')`. Das Ergebnis in den bestehenden `Article`-Typ übernehmen. `filterArticles()`, `buildFeedItems()` und die Statistik funktionieren dann unverändert.
2. Optional das Ergebnis in `localStorage` oder IndexedDB zwischenspeichern, damit die App offline startet. Das ist ein separater Schlüssel (z. B. `news_app_cache_v1`) und keine Nutzerdaten.
3. **Cluster:** Für den Anfang redaktionell kuratieren (eine Cluster-Datei im Proxy, die Artikel-IDs zuordnet). Ein automatisches Clustering, etwa über Schlagwort-Überschneidung der Schlagzeilen, sollte transparent und erklärbar bleiben und keine KI-Zusammenfassungen erzeugen.
4. `paywalled` pro Artikel kann der Proxy aus bekannten URL-Mustern der Verlage ableiten (z. B. `/plus/`) oder konservativ aus dem Paywall-Status der Quelle übernehmen.
