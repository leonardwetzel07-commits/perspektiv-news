#!/usr/bin/env node
/**
 * Holt die offiziellen RSS-/Atom-Feeds aller Quellen, reduziert sie auf erlaubte
 * Metadaten und schreibt public/feeds.json. Läuft zeitgesteuert in GitHub Actions –
 * die Verlage sehen nur diesen Abruf, nie die IP-Adressen der Leserinnen und Leser.
 *
 *   node scripts/fetch-feeds.mjs [--out public/feeds.json]
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { SOURCES, SOURCES_BY_ID } from '../src/data/sources.js'
import { clusterArticles, parseFeed } from './lib/normalize.mjs'

const outArg = process.argv.indexOf('--out')
const OUT = resolve(outArg > -1 ? process.argv[outArg + 1] : 'public/feeds.json')
const UA = 'PerspektivFeedBot/1.0 (+RSS-Reader; nur Schlagzeilen und Links)'

async function fetchSource(source) {
  const started = Date.now()
  try {
    const res = await fetch(source.feed, {
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9' },
      signal: AbortSignal.timeout(20000),
      redirect: 'follow',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const articles = parseFeed(await res.text(), source)
    return { status: { id: source.id, ok: true, count: articles.length, ms: Date.now() - started }, articles }
  } catch (err) {
    return { status: { id: source.id, ok: false, count: 0, error: String(err.message ?? err).slice(0, 120) }, articles: [] }
  }
}

const results = await Promise.all(SOURCES.filter((s) => s.feed).map(fetchSource))
const all = results.flatMap((r) => r.articles).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const { articles, clusters } = clusterArticles(all, SOURCES_BY_ID)

const payload = {
  schema: 'perspektiv-feeds/1',
  generatedAt: new Date().toISOString(),
  sources: results.map((r) => r.status),
  clusters,
  articles,
}

await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(payload))

for (const r of results) {
  const s = r.status
  console.log(`${s.ok ? '✓' : '✗'} ${s.id.padEnd(5)} ${s.ok ? `${s.count} Artikel` : s.error}`)
}
console.log(`→ ${articles.length} Artikel, ${clusters.length} Cluster → ${OUT}`)
if (!articles.length) {
  console.error('Keine Artikel abgerufen – breche ab, damit die alte Version online bleibt.')
  process.exit(1)
}
