/**
 * Automatische Übersetzung der Schlagzeilen ins Deutsche.
 *
 * Grundsätze:
 *  - Übersetzt wird nur die Schlagzeile (keine Volltexte, keine Zusammenfassung).
 *  - Sinntreue vor Stil: Zuschreibungen („sagt“, „laut“, „angeblich“), Zitate,
 *    Zahlen, Namen und Unsicherheiten bleiben exakt erhalten.
 *  - Bereits übersetzte Schlagzeilen werden aus der zuletzt veröffentlichten
 *    feeds.json übernommen und nicht erneut übersetzt (spart Kosten).
 *  - Ohne API-Schlüssel oder bei Fehlern bleibt die Originalschlagzeile stehen.
 *
 * Anbieter: DeepL API (Free oder Pro), Schlüssel in der Umgebungsvariable DEEPL_API_KEY
 * (in GitHub als Repository-Secret). Free-Schlüssel enden auf ":fx".
 */

const BATCH_SIZE = 50
/** Plausibilitätsprüfung: nichts Leeres, nichts massiv Längeres/Kürzeres als das Original. */
function plausible(original, translated) {
  const t = translated.trim()
  if (!t || t.length > original.length * 2.5 + 20 || t.length < original.length * 0.3) return false
  // Zahlen aus dem Original müssen in der Übersetzung wieder auftauchen.
  const nums = original.match(/\d+(?:[.,]\d+)?/g) ?? []
  return nums.every((n) => t.includes(n) || t.includes(n.replace(',', '.')) || t.includes(n.replace('.', ',')))
}

async function translateWithDeepL(batch, { apiKey }) {
  const host = apiKey.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com'
  const items = []
  // DeepL erkennt die Ausgangssprache je Anfrage – daher nach Sprache gruppieren.
  for (const lang of [...new Set(batch.map((a) => a.language))]) {
    const group = batch.filter((a) => a.language === lang)
    const res = await fetch(`${host}/v2/translate`, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: group.map((a) => a.headline),
        source_lang: lang.toUpperCase(),
        target_lang: 'DE',
        // Kontext wird von DeepL nur zur Einordnung genutzt, nicht übersetzt oder berechnet.
        context: 'Dies sind Schlagzeilen internationaler Nachrichtenmedien. Sie werden sinngetreu und neutral übersetzt; Zuschreibungen, Zitate, Zahlen und Namen bleiben erhalten.',
        formality: 'prefer_more',
        preserve_formatting: true,
      }),
      signal: AbortSignal.timeout(30000),
    })
    // 456 = Kontingent erschöpft (Free: 500.000 Zeichen/Monat) – dann bleiben die Originale stehen.
    if (!res.ok) throw new Error(`DeepL HTTP ${res.status}${res.status === 456 ? ' (Monatskontingent erschöpft)' : ''}`)
    const json = await res.json()
    json.translations.forEach((t, i) => items.push({ id: group[i].id, de: t.text }))
  }
  return { items, usage: null, servedBy: 'DeepL' }
}

/**
 * @param {Array} articles      normalisierte Artikel
 * @param {Object} previous     zuletzt veröffentlichte feeds.json (oder null)
 * @returns {{ articles: Array, stats: Object }}
 */
export async function translateHeadlines(articles, previous, env = process.env) {
  const apiKey = env.DEEPL_API_KEY?.trim()
  const label = 'DeepL'

  // 1) Vorhandene Übersetzungen wiederverwenden (gleiche id + gleiche Originalschlagzeile).
  const cache = new Map()
  for (const a of previous?.articles ?? []) {
    if (a.translation?.text) cache.set(`${a.id}|${a.headline}`, a.translation)
  }

  const out = articles.map((a) => {
    const hit = a.language !== 'de' ? cache.get(`${a.id}|${a.headline}`) : null
    return hit ? { ...a, translation: hit } : a
  })
  const todo = out.filter((a) => a.language !== 'de' && !a.translation)
  const stats = { provider: label, reused: out.length - todo.length, translated: 0, failed: 0, skipped: 0 }

  if (!apiKey) {
    stats.skipped = todo.length
    return { articles: out, stats }
  }

  const byId = new Map(out.map((a, i) => [a.id, i]))
  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    const batch = todo.slice(i, i + BATCH_SIZE)
    try {
      const result = await translateWithDeepL(batch, { apiKey })
      const got = new Map(result.items.map((t) => [t.id, t.de]))
      for (const a of batch) {
        const de = got.get(a.id)
        if (de && plausible(a.headline, de)) {
          out[byId.get(a.id)] = { ...out[byId.get(a.id)], translation: { text: de.trim(), provider: label, from: a.language } }
          stats.translated += 1
        } else {
          stats.failed += 1
        }
      }
    } catch (err) {
      stats.failed += batch.length
      console.error(`Übersetzung fehlgeschlagen (${label}):`, String(err?.message ?? err).slice(0, 200))
    }
  }
  return { articles: out, stats }
}
