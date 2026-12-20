/**
 * Normalisierung von RSS-/Atom-Feeds auf die rechtlich erlaubten Metadaten
 * (Schlagzeile, Datum, Link, kurzer Teaser) sowie ein transparentes,
 * regelbasiertes Themen-Clustering. Keine KI, keine Volltexte, keine Bilder.
 */
import { XMLParser } from 'fast-xml-parser'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  htmlEntities: true,
  processEntities: true,
})

const HOUR = 60 * 60 * 1000
export const MAX_AGE_HOURS = 48
export const MAX_PER_SOURCE = 20
export const TEASER_MAX = 160

const ENTITY_MAP = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ',
  '&hellip;': '…', '&ndash;': '–', '&mdash;': '—', '&lsquo;': '‘', '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”', '&bdquo;': '„',
}

export function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&[a-z]+;|&#39;/gi, (m) => ENTITY_MAP[m.toLowerCase()] ?? m)
}

const textOf = (v) => {
  if (v == null) return ''
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (Array.isArray(v)) return textOf(v[0])
  if (typeof v === 'object') return textOf(v['#text'])
  return ''
}

export const cleanText = (v) =>
  decodeEntities(
    textOf(v)
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  ).replace(/\s+/g, ' ').trim()

/** Erster Satz, höchstens TEASER_MAX Zeichen – ein sehr kurzer Auszug. */
export function makeTeaser(description, headline) {
  const text = cleanText(description)
  if (!text || text.toLowerCase() === headline.toLowerCase()) return ''
  const first = (text.match(/^.+?[.!?](?=\s|$)/) ?? [text])[0].trim()
  if (first.length <= TEASER_MAX) return first
  const cut = first.slice(0, TEASER_MAX)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : TEASER_MAX).replace(/[,;:\s]+$/, '')} …`
}

function linkOf(item) {
  const l = item.link
  if (typeof l === 'string') return l.trim()
  if (Array.isArray(l)) {
    const alt = l.find((x) => typeof x === 'object' && (!x['@_rel'] || x['@_rel'] === 'alternate')) ?? l[0]
    return typeof alt === 'string' ? alt.trim() : (alt?.['@_href'] ?? '').trim()
  }
  if (l && typeof l === 'object') return (l['@_href'] ?? l['#text'] ?? '').trim()
  const guid = item.guid
  const g = textOf(guid)
  return /^https?:\/\//.test(g) ? g : ''
}

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

/* ---------- Themenfeld (Schlagwort-Regeln) ---------- */

const TOPIC_RULES = {
  security: ['war', 'wars', 'krieg*', 'guerre', 'militar*', 'military', 'militär*', 'attack*', 'angriff*', 'attaque*', 'drone*', 'drohne*', 'missile*', 'rakete*', 'army', 'armee', 'troops', 'truppen', 'soldier*', 'soldat*', 'airstrike*', 'luftangriff*', 'bomb*', 'shooting', 'terror*', 'killed', 'getötet*'],
  diplomacy: ['talks', 'gespräch*', 'summit', 'gipfel*', 'ceasefire', 'truce', 'waffenruhe', 'waffenstillstand', 'cessez-le-feu', 'negotiat*', 'verhandl*', 'négoci*', 'diplomat*', 'sanction*', 'sanktion*', 'treaty', 'abkommen', 'accord', 'peace', 'frieden*', 'paix'],
  economy: ['economy', 'economic', 'wirtschaft*', 'économ*', 'inflation', 'tariff*', 'zoll', 'zölle*', 'douane*', 'market*', 'markt', 'märkte', 'trade', 'handel*', 'commerce', 'interest rate*', 'zins*', 'budget', 'haushalt*', 'oil', 'ölpreis*', 'pétrole', 'gdp', 'bip', 'stocks', 'börse*', 'bank', 'banks', 'debt', 'schulden'],
  climate: ['climate', 'klima*', 'climat*', 'flood*', 'flut*', 'hochwasser', 'inondation*', 'storm*', 'sturm*', 'tempête*', 'wildfire*', 'waldbr*', 'heatwave*', 'hitze*', 'emission*', 'earthquake*', 'erdbeben', 'séisme*', 'mudslide*', 'drought*', 'dürre*', 'cyclone*', 'typhoon*', 'taifun*', 'hurricane*'],
  ocean: ['ocean*', 'ozean*', 'océan*', 'sea level', 'fisher*', 'fischer*', 'marine', 'coral*', 'korallen*'],
  tech: ['ai', 'ki', 'artificial intelligence', 'künstliche intelligenz', 'chip*', 'semiconductor*', 'halbleiter*', 'cyber*', 'satellit*', 'satellite*', 'tech', 'technolog*', 'internet', 'software'],
}

const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function compile(variant) {
  const prefix = variant.endsWith('*')
  const v = escapeRe(norm(prefix ? variant.slice(0, -1) : variant))
  return new RegExp(`(?<![\\p{L}\\p{N}])${v}${prefix ? '' : '(?![\\p{L}\\p{N}])'}`, 'u')
}

const TOPIC_MATCHERS = Object.entries(TOPIC_RULES).map(([topic, words]) => [topic, words.map(compile)])

export function classifyTopic(text) {
  const t = norm(text)
  let best = 'politics'
  let bestScore = 0
  for (const [topic, res] of TOPIC_MATCHERS) {
    const score = res.reduce((n, re) => n + (re.test(t) ? 1 : 0), 0)
    if (score > bestScore) {
      best = topic
      bestScore = score
    }
  }
  return best
}

/* ---------- Schlagwörter für das Clustering (mehrsprachig: DE/EN/FR) ---------- */

/** Kanonischer (deutscher) Name -> Varianten. Varianten mit * = Präfix. Großschreibung in CASE_SENSITIVE. */
const ENTITIES = {
  Ukraine: ['ukrain*', 'kyiv', 'kiew', 'kiev', 'kyjiw'],
  Russland: ['russland', 'russia', 'russian*', 'russisch*', 'russie', 'russe', 'russes', 'kremlin', 'kreml'],
  USA: ['united states', 'vereinigte staaten', 'etats-unis', 'washington', 'white house', 'weißes haus', 'weisses haus', 'maison blanche'],
  China: ['china', 'chinese', 'chines*', 'chine', 'chinois*', 'beijing', 'peking', 'pekin'],
  Israel: ['israel*'],
  Gaza: ['gaza*', 'hamas'],
  Iran: ['iran*', 'teheran', 'tehran'],
  Syrien: ['syria*', 'syrien*', 'syrie*', 'damascus', 'damaskus', 'damas'],
  Libanon: ['lebanon', 'lebanese', 'libanon*', 'liban*', 'hezbollah', 'hisbollah'],
  Jemen: ['yemen*', 'jemen*', 'houthi*', 'huthi*'],
  Sudan: ['sudan*', 'soudan*', 'darfur'],
  Taiwan: ['taiwan*'],
  Japan: ['japan*', 'japon*', 'tokyo', 'tokio'],
  Indien: ['india', 'indian', 'indien', 'indische*', 'inde'],
  Pakistan: ['pakistan*'],
  Afghanistan: ['afghan*'],
  Nordkorea: ['north korea*', 'nordkorea*', 'pyongyang', 'coree du nord'],
  Südkorea: ['south korea*', 'südkorea*', 'sudkorea*', 'seoul', 'coree du sud'],
  Venezuela: ['venezuela*'],
  Mexiko: ['mexico', 'mexiko', 'mexique', 'mexican*'],
  Kanada: ['canada', 'kanada', 'canadian*'],
  Brasilien: ['brazil*', 'brasilien*', 'bresil*'],
  Deutschland: ['germany', 'german', 'deutschland', 'allemagne', 'bundesregierung'],
  Frankreich: ['frankreich', 'französisch*', 'paris', 'elysee'],
  Großbritannien: ['britain', 'british', 'großbritannien', 'grossbritannien', 'royaume-uni', 'london'],
  EU: ['european union', 'europäische union', 'europaische union', 'union europeenne', 'brussels', 'brüssel', 'brussel', 'bruxelles'],
  Nato: ['nato', 'otan'],
  Türkei: ['turkey', 'turkish', 'türkei', 'turkei', 'turquie', 'ankara'],
  Ägypten: ['egypt*', 'ägypten', 'agypten', 'cairo', 'kairo', 'le caire'],
  'Saudi-Arabien': ['saudi*'],
  Polen: ['poland', 'polish', 'polen', 'pologne'],
  Ungarn: ['hungary', 'hungarian', 'ungarn', 'hongrie'],
  Grönland: ['greenland', 'grönland', 'gronland', 'groenland'],
  Philippinen: ['philippin*'],
  Indonesien: ['indonesia*', 'indonesien', 'indonesie'],
  Australien: ['australia*', 'australien', 'australie'],
  Myanmar: ['myanmar'],
  Kuba: ['cuba*', 'kuba*'],
  Kolumbien: ['colombia*', 'kolumbien', 'colombie'],
  Ecuador: ['ecuador*', 'equateur'],
  Trump: ['trump*'],
  Putin: ['putin*', 'poutine'],
  Selenskyj: ['zelensk*', 'selensk*', 'zelenskyy'],
  Netanjahu: ['netanyahu', 'netanjahu', 'netanyahou'],
  'Xi Jinping': ['xi jinping'],
  Merz: ['merz'],
  Macron: ['macron'],
  Starmer: ['starmer'],
  Modi: ['modi'],
  Erdoğan: ['erdogan'],
  Waffenruhe: ['ceasefire', 'truce', 'waffenruhe', 'waffenstillstand', 'feuerpause', 'cessez-le-feu'],
  Zölle: ['tariff*', 'zoll', 'zölle*', 'zolle*', 'droits de douane'],
  Klima: ['climate', 'klima*', 'climat*', 'cop3*'],
  Wahl: ['election*', 'wahl', 'wahlen', 'präsidentschaftswahl', 'election', 'elections', 'vote', 'abstimmung'],
  Erdbeben: ['earthquake*', 'erdbeben', 'seisme*'],
  Atomprogramm: ['nuclear', 'atom*', 'nucleaire*'],
  Migration: ['refugee*', 'migrant*', 'flüchtling*', 'fluchtling*', 'migration', 'asyl*', 'asylum'],
}
const CASE_SENSITIVE = { USA: [/\bUS\b/, /\bU\.S\.(?=\s|$|,)/, /\bUSA\b/], 'UN': [/\bUN\b/, /\bONU\b/, /\bUNO\b/] }
const GENERIC = new Set(['USA', 'Waffenruhe', 'Zölle', 'Klima', 'Wahl', 'Erdbeben', 'Atomprogramm', 'Migration', 'UN'])

/** Personen implizieren ihr Land (damit „Selenskyj“ und „Ukraine“ zusammenfinden). */
const IMPLIES = { Selenskyj: 'Ukraine', Putin: 'Russland', Netanjahu: 'Israel', Trump: 'USA', 'Xi Jinping': 'China', Merz: 'Deutschland', Macron: 'Frankreich', Starmer: 'Großbritannien', Modi: 'Indien', Erdoğan: 'Türkei' }

const ENTITY_MATCHERS = Object.entries(ENTITIES).map(([name, variants]) => [name, variants.map(compile)])

export function extractEntities(text) {
  const t = norm(text)
  const found = new Set()
  for (const [name, res] of ENTITY_MATCHERS) if (res.some((re) => re.test(t))) found.add(name)
  for (const [name, res] of Object.entries(CASE_SENSITIVE)) if (res.some((re) => re.test(text))) found.add(name)
  for (const name of [...found]) if (IMPLIES[name]) found.add(IMPLIES[name])
  return found
}

/* ---------- Feed -> Artikel ---------- */

export function parseFeed(xml, source, { now = Date.now(), includeTeaser = false, scope = 'world', state = null, maxItems = MAX_PER_SOURCE } = {}) {
  const doc = parser.parse(xml)
  const raw = doc?.rss?.channel?.item ?? doc?.['rdf:RDF']?.item ?? doc?.feed?.entry ?? []
  const items = Array.isArray(raw) ? raw : [raw]
  const out = []
  const seen = new Set()
  for (const it of items) {
    const headline = cleanText(it.title)
    const url = linkOf(it)
    const dateRaw = textOf(it.pubDate ?? it['dc:date'] ?? it.published ?? it.updated)
    const time = new Date(dateRaw).getTime()
    if (!headline || !/^https?:\/\//.test(url) || !Number.isFinite(time)) continue
    if (time < now - MAX_AGE_HOURS * HOUR || time > now + HOUR) continue
    if (seen.has(url)) continue
    seen.add(url)
    // Bewusst NICHT übernommen: content:encoded, Bilder (enclosure/media:*), Autoren.
    // Der Teaser wird nur intern für Themen/Clustering genutzt und standardmäßig NICHT veröffentlicht
    // (Leistungsschutzrecht: nur Schlagzeile + Link). Mit includeTeaser: true wird er mit ausgeliefert.
    const teaser = makeTeaser(it.description ?? it.summary, headline)
    out.push({
      id: `${source.id}-${hash(url)}`,
      sourceId: source.id,
      clusterId: null,
      headline,
      teaser: includeTeaser ? teaser : '',
      _context: teaser,
      publishedAt: new Date(Math.min(time, now)).toISOString(),
      url,
      topic: classifyTopic(`${headline} ${teaser}`),
      language: source.languages[0],
      paywalled: source.paywall !== 'free',
      scope,
      ...(state ? { state } : {}),
    })
  }
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, maxItems)
}

/* ---------- Transparentes Clustering ---------- */

/**
 * Gruppiert Artikel, die mindestens zwei gemeinsame Schlagwörter (davon mindestens
 * ein spezifisches, z. B. ein Land oder eine Person) teilen. Ein Cluster braucht
 * Quellen aus mindestens zwei Weltregionen. Pro Quelle zählt nur der neueste Artikel.
 */
export function clusterArticles(articles, sourcesById, { maxClusters = 8, windowHours = 36, now = Date.now() } = {}) {
  const recent = articles
    .filter((a) => a.scope !== 'de' && new Date(a.publishedAt).getTime() >= now - windowHours * HOUR)
    .map((a) => ({ a, ents: extractEntities(`${a.headline} ${a._context ?? a.teaser}`) }))
    .filter((x) => x.ents.size >= 2)

  const groups = []
  for (const x of recent) {
    let best = null
    let bestShared = null
    for (const g of groups) {
      if (g.members.some((m) => m.a.sourceId === x.a.sourceId)) continue
      const shared = [...g.key].filter((e) => x.ents.has(e))
      const specific = shared.filter((e) => !GENERIC.has(e))
      if (shared.length >= 2 && specific.length >= 1 && (!bestShared || shared.length > bestShared.length)) {
        best = g
        bestShared = shared
      }
    }
    if (best) {
      best.members.push(x)
      if (best.members.length === 2) best.key = new Set(bestShared)
    } else {
      groups.push({ key: new Set(x.ents), members: [x] })
    }
  }

  const clusters = groups
    .filter((g) => g.members.length >= 2 && new Set(g.members.map((m) => sourcesById[m.a.sourceId].region)).size >= 2)
    .map((g) => {
      const members = g.members.slice(0, 6)
      const keyAll = [...g.key]
      const key = keyAll
        .filter((k) => !keyAll.some((o) => IMPLIES[o] === k))
        .sort((p, q) => Number(GENERIC.has(p)) - Number(GENERIC.has(q)))
        .slice(0, 3)
      const regions = new Set(members.map((m) => sourcesById[m.a.sourceId].region))
      const id = `c-${hash([...key].sort().join('|'))}`
      const topicCount = {}
      for (const m of members) topicCount[m.a.topic] = (topicCount[m.a.topic] || 0) + 1
      const topic = Object.entries(topicCount).sort((p, q) => q[1] - p[1])[0][0]
      return {
        id,
        title: key.join(' · '),
        description: `Automatisch gruppiert: ${members.length} Quellen aus ${regions.size} Weltregionen nennen gemeinsam die Schlagwörter ${key.map((k) => `„${k}“`).join(', ')}. Keine inhaltliche Zusammenfassung.`,
        topic,
        keywords: key,
        articleIds: members.map((m) => m.a.id),
        latestAt: members[0].a.publishedAt,
      }
    })
    .sort((p, q) => q.articleIds.length - p.articleIds.length || q.latestAt.localeCompare(p.latestAt))
    .slice(0, maxClusters)

  const byArticle = new Map()
  for (const c of clusters) for (const id of c.articleIds) byArticle.set(id, c.id)
  return {
    clusters: clusters.map(({ latestAt, ...c }) => c),
    articles: articles.map((a) => (byArticle.has(a.id) ? { ...a, clusterId: byArticle.get(a.id) } : a)),
  }
}
