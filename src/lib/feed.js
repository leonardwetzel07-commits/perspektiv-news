import { SOURCES_BY_ID } from '../data/sources'
import { REGION_ORDER } from '../data/taxonomy'

/* ---------- Zeitformatierung ---------- */

const rtf = new Intl.RelativeTimeFormat('de', { numeric: 'auto', style: 'short' })
const dtf = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' })

export function formatRelative(iso, now = Date.now()) {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(diffSec)
  if (abs < 60) return 'gerade eben'
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  return rtf.format(Math.round(diffSec / 86400), 'day')
}

export const formatAbsolute = (iso) => dtf.format(new Date(iso))

export const sortNewestFirst = (a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)

export const regionOf = (article) => SOURCES_BY_ID[article.sourceId].region

/* ---------- Filter (transparent, vom Nutzer gesteuert) ---------- */

/**
 * Wendet ausschließlich die vom Nutzer gesetzten Filter an. Es gibt keine
 * versteckte Gewichtung oder Personalisierung.
 */
export function filterArticles(state, articles) {
  const { filters, mutedSources, followedSources } = state
  const germany = filters.mode === 'germany'
  return articles.filter((a) => {
    if (mutedSources.includes(a.sourceId)) return false
    if (filters.followedOnly && !followedSources.includes(a.sourceId)) return false
    if (germany) {
      // Deutschland-Modus: nur Inlands- und Regionalnachrichten, optional nach Bundesland.
      if (a.scope !== 'de') return false
      if (filters.states.length && !(a.state ? filters.states.includes(a.state) : filters.states.includes('DE'))) return false
      return !(filters.freeOnly && a.paywalled)
    }
    if (a.scope === 'de') return false
    if (filters.regions.length && !filters.regions.includes(regionOf(a))) return false
    if (filters.language !== 'all' && a.language !== filters.language) return false
    if (filters.freeOnly && a.paywalled) return false
    return true
  })
}

/**
 * Baut die Feed-Einträge: Artikel desselben Clusters werden zu einer
 * „Alle Perspektiven"-Karte zusammengefasst (ab 2 sichtbaren Artikeln).
 * Sortierung: chronologisch, neueste zuerst.
 */
export function buildFeedItems(articles, clustersById) {
  const byCluster = new Map()
  const items = []
  for (const a of articles) {
    if (a.clusterId) {
      if (!byCluster.has(a.clusterId)) byCluster.set(a.clusterId, [])
      byCluster.get(a.clusterId).push(a)
    } else {
      items.push({ type: 'article', key: a.id, article: a, latestAt: a.publishedAt, bucket: regionOf(a) })
    }
  }
  for (const [clusterId, list] of byCluster) {
    const sorted = [...list].sort(sortNewestFirst)
    if (sorted.length === 1 || !clustersById[clusterId]) {
      for (const a of sorted) items.push({ type: 'article', key: a.id, article: a, latestAt: a.publishedAt, bucket: regionOf(a) })
    } else {
      items.push({
        type: 'cluster',
        key: clusterId,
        cluster: clustersById[clusterId],
        articles: sorted,
        latestAt: sorted[0].publishedAt,
        bucket: 'multi',
      })
    }
  }
  return items.sort((x, y) => new Date(y.latestAt) - new Date(x.latestAt))
}

/**
 * Regions-Balance: Nimmt jeweils den neuesten Eintrag, dessen Region sich von der
 * des vorherigen Eintrags unterscheidet. Innerhalb einer Region bleibt die
 * Reihenfolge chronologisch – nachvollziehbar statt algorithmisch undurchsichtig.
 */
export function balanceByRegion(items) {
  const pool = [...items]
  const result = []
  let lastBucket = null
  while (pool.length) {
    let idx = pool.findIndex((it) => it.bucket !== lastBucket)
    if (idx === -1) idx = 0
    const [picked] = pool.splice(idx, 1)
    result.push(picked)
    lastBucket = picked.bucket
  }
  return result
}

/* ---------- Private Lesestatistik (rein lokal) ---------- */

const DAY = 24 * 60 * 60 * 1000

export function weeklyStats(readLog, now = Date.now()) {
  const since = now - 7 * DAY
  const entries = Object.entries(readLog).filter(([, e]) => new Date(e.lastAt).getTime() >= since)

  const byRegion = Object.fromEntries(REGION_ORDER.map((r) => [r, 0]))
  const bySource = {}
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now - (6 - i) * DAY)
    return { key: d.toDateString(), label: d.toLocaleDateString('de-DE', { weekday: 'short' }), count: 0 }
  })

  for (const [, e] of entries) {
    byRegion[e.region] = (byRegion[e.region] || 0) + 1
    bySource[e.sourceId] = (bySource[e.sourceId] || 0) + 1
    const day = byDay.find((d) => d.key === new Date(e.lastAt).toDateString())
    if (day) day.count += 1
  }

  const total = entries.length
  const regionShares = REGION_ORDER.map((r) => ({
    region: r,
    count: byRegion[r],
    share: total ? byRegion[r] / total : 0,
  }))
  const dominant = regionShares.reduce((max, r) => (r.count > max.count ? r : max), regionShares[0])
  const missingRegions = regionShares.filter((r) => r.count === 0).map((r) => r.region)

  return {
    total,
    regionShares,
    bySource: Object.entries(bySource)
      .map(([sourceId, count]) => ({ sourceId, count }))
      .sort((a, b) => b.count - a.count),
    byDay,
    dominant: total ? dominant : null,
    missingRegions,
  }
}

/** Rundet Anteile so, dass die Summe exakt 100 % ergibt (größter Rest). */
export function toPercentages(shares) {
  const raw = shares.map((s) => s * 100)
  const floored = raw.map(Math.floor)
  let remainder = 100 - floored.reduce((a, b) => a + b, 0)
  if (shares.every((s) => s === 0)) return floored
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac)
  for (const { i } of order) {
    if (remainder <= 0) break
    floored[i] += 1
    remainder -= 1
  }
  return floored
}
