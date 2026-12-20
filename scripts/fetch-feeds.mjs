#!/usr/bin/env node
/**
 * Holt die offiziellen RSS-/Atom-Feeds aller Quellen, reduziert sie auf erlaubte
 * Metadaten und schreibt public/feeds.json. Läuft zeitgesteuert in GitHub Actions –
 * die Verlage sehen nur diesen Abruf, nie die IP-Adressen der Leserinnen und Leser.
 *
 *   node scripts/fetch-feeds.mjs [--out public/feeds.json]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { SOURCES, SOURCES_BY_ID } from '../src/data/sources.js'
import { clusterArticles, parseFeed } from './lib/normalize.mjs'
import { translateHeadlines } from './lib/translate.mjs'

const outArg = process.argv.indexOf('--out')
const OUT = resolve(outArg > -1 ? process.argv[outArg + 1] : 'public/feeds.json')
const UA = 'PerspektivFeedBot/1.0 (+RSS-Reader; nur Schlagzeilen und Links)'
const INCLUDE_TEASER = process.env.INCLUDE_TEASER === 'true'
// Zuletzt erzeugte feeds.json als Übersetzungs-Cache: lokale Datei (GitHub-Actions-Cache) oder URL.
const PREVIOUS_FILE = process.env.PREVIOUS_FEEDS_FILE
const PREVIOUS_URL = process.env.PREVIOUS_FEEDS_URL

async function loadPrevious() {
  if (PREVIOUS_FILE) {
    try {
      return JSON.parse(await readFile(PREVIOUS_FILE, 'utf8'))
    } catch {
      return null
    }
  }
  if (!PREVIOUS_URL) return null
  try {
    const res = await fetch(PREVIOUS_URL, { signal: AbortSignal.timeout(15000) })
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

async function fetchFeed(source, feed) {
  const started = Date.now()
  try {
    const res = await fetch(feed.url, {
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9' },
      signal: AbortSignal.timeout(30000),
      redirect: 'follow',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const articles = parseFeed(await res.text(), source, {
      includeTeaser: INCLUDE_TEASER,
      scope: feed.scope,
      state: feed.state,
      maxItems: feed.state ? 12 : 20,
    })
    return { ok: true, count: articles.length, ms: Date.now() - started, articles }
  } catch (err) {
    return { ok: false, count: 0, error: String(err.message ?? err).slice(0, 120), articles: [] }
  }
}

/** Alle Feeds einer Quelle: Haupt-Feed (Welt) + optionale Zusatz-Feeds (Deutschland/Bundesländer). */
async function fetchSource(source) {
  const feeds = [{ url: source.feed, scope: 'world' }, ...(source.extraFeeds ?? [])]
  const results = await Promise.all(feeds.map((f) => fetchFeed(source, f)))
  const main = results[0]
  const extra = results.slice(1)
  // Doppelte Links (z. B. Inland + Bundesland) nur einmal – die Version mit Bundesland gewinnt.
  const byUrl = new Map()
  for (const a of results.flatMap((r) => r.articles)) {
    const prev = byUrl.get(a.url)
    if (!prev || (!prev.state && a.state)) byUrl.set(a.url, a)
  }
  const failedExtra = extra.map((r, i) => (r.ok ? null : feeds[i + 1].state ?? feeds[i + 1].scope)).filter(Boolean)
  return {
    status: {
      id: source.id,
      ok: main.ok,
      count: byUrl.size,
      ...(main.ok ? {} : { error: main.error }),
      ...(failedExtra.length ? { failedExtra } : {}),
    },
    articles: [...byUrl.values()],
  }
}

const results = await Promise.all(SOURCES.filter((s) => s.feed).map(fetchSource))
const all = results.flatMap((r) => r.articles).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const clustered = clusterArticles(all, SOURCES_BY_ID)
const clusters = clustered.clusters
const { articles: translatedArticles, stats: translation } = await translateHeadlines(clustered.articles, await loadPrevious())
// Interne Hilfsfelder (z. B. der nicht veröffentlichte Teaser) vor dem Schreiben entfernen.
const articles = translatedArticles.map(({ _context, ...a }) => a)

const payload = {
  schema: 'perspektiv-feeds/1',
  generatedAt: new Date().toISOString(),
  sources: results.map((r) => r.status),
  translation: { provider: translation.provider, note: 'Maschinelle Übersetzung der Schlagzeilen; Original wird stets mit angezeigt.' },
  clusters,
  articles,
}

await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(payload))

for (const r of results) {
  const s = r.status
  console.log(`${s.ok ? '✓' : '✗'} ${s.id.padEnd(5)} ${s.ok ? `${s.count} Artikel` : s.error}${s.failedExtra ? ` (Zusatz-Feeds fehlgeschlagen: ${s.failedExtra.join(', ')})` : ''}`)
}
console.log(`→ ${articles.length} Artikel, ${clusters.length} Cluster → ${OUT}`)
console.log(`Übersetzung (${translation.provider}): ${translation.translated} neu, ${translation.reused} wiederverwendet/deutsch, ${translation.failed} fehlgeschlagen, ${translation.skipped} ohne API-Schlüssel übersprungen`)
if (!articles.length) {
  console.error('Keine Artikel abgerufen – breche ab, damit die alte Version online bleibt.')
  process.exit(1)
}
