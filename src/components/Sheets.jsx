import { useEffect, useRef, useState } from 'react'
import { Check, ExternalLink, FolderPlus, Lock, LockOpen, ShieldCheck, Globe } from 'lucide-react'
import { SOURCES_BY_ID } from '../data/sources'
import { LANGUAGE_LABELS, PAYWALL_LABELS, REGIONS } from '../data/taxonomy'
import { useData } from '../state/data'
import { formatAbsolute, formatRelative } from '../lib/feed'
import { STORAGE_KEY, useStore } from '../state/store'
import FilterControls from './FilterControls'
import { RegionTag, Sheet, SourceBadge } from './ui'

/* ---------- In-App-Reader (simulierter In-App-Browser) ---------- */

export function ReaderSheet({ article, onClose }) {
  const { state, dispatch } = useStore()
  const loggedFor = useRef(null)

  // Zählt das Öffnen im Reader lokal als Lesevorgang (einmal pro Öffnen).
  useEffect(() => {
    if (article && loggedFor.current !== article.id) {
      loggedFor.current = article.id
      dispatch({ type: 'logRead', article, via: 'reader' })
    }
    if (!article) loggedFor.current = null
  }, [article, dispatch])

  if (!article) return <Sheet open={false} onClose={onClose} />
  const source = SOURCES_BY_ID[article.sourceId]
  const host = new URL(article.url).host
  const entry = state.readLog[article.id]

  return (
    <Sheet
      open
      onClose={onClose}
      title="Original-Artikel"
      subtitle="Simulierter In-App-Browser"
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-paper">
            Zurück zum Feed
          </button>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer external"
            referrerPolicy="no-referrer"
            className="inline-flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:opacity-90"
          >
            Beim Verlag lesen
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      }
    >
      <div className="overflow-hidden rounded-2xl border border-line">
        <div className="flex items-center gap-2 border-b border-line bg-paper px-3 py-2">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 font-mono text-[11px] text-muted">
            <Lock className="h-3 w-3 shrink-0" />
            <span className="truncate">{article.url}</span>
          </div>
        </div>

        <div className="space-y-3 bg-surface p-4">
          <div className="flex items-center gap-3">
            <SourceBadge sourceId={source.id} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{source.name}</p>
              <p className="font-mono text-[10px] text-muted uppercase">
                {formatRelative(article.publishedAt)} · {formatAbsolute(article.publishedAt)}
              </p>
            </div>
          </div>
          <h3 className="font-serif text-xl leading-snug text-ink">{article.headline}</h3>
          {article.originalHeadline && (
            <p className="text-xs text-muted italic" lang={article.language}>
              {article.translatedBy ? `Original: ${article.originalHeadline}` : article.originalHeadline}
            </p>
          )}
          {article.translatedBy && (
            <p className="text-[11px] text-muted">Die deutsche Schlagzeile ist eine automatische Übersetzung ({article.translatedBy}) und kann vom Original abweichen. Maßgeblich ist das Original.</p>
          )}
          {article.teaser && <p className="text-sm leading-relaxed text-ink-soft">{article.teaser}</p>}
          <div className="flex flex-wrap gap-2 font-mono text-[10px] text-muted uppercase">
            <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5">
              {article.paywalled ? <Lock className="h-3 w-3" /> : <LockOpen className="h-3 w-3" />}
              {!article.paywalled ? 'Frei zugänglich' : article.demo ? 'Hinter Paywall' : 'Evtl. hinter Paywall'}
            </span>
            <span className="rounded-full border border-line px-2 py-0.5">{LANGUAGE_LABELS[article.language]}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2 rounded-2xl bg-accent-soft p-4 text-xs leading-relaxed text-ink-soft">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Globe className="h-4 w-4" /> Wird extern geladen – Traffic verbleibt beim Verlag
        </p>
        <p>
          Der vollständige Artikel wird ausschließlich auf <span className="font-mono">{host}</span> angezeigt. Perspektiv speichert und zeigt keine Volltexte. Beim Öffnen gelten die Datenschutzbestimmungen des Verlags; es wird kein Referrer übermittelt.
        </p>
        {article.demo && <p className="text-muted">Beispielmeldung: Der Link führt zur Startseite der Quelle.</p>}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
        <ShieldCheck className="h-3.5 w-3.5" />
        Lokal gezählt{entry ? ` (${entry.count}× geöffnet)` : ''} – nur auf diesem Gerät, für deine private Statistik.
      </p>
    </Sheet>
  )
}

/* ---------- Faktischer Quellen-Steckbrief ---------- */

function Fact({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-right text-sm text-ink">{children}</dd>
    </div>
  )
}

export function SourceSheet({ sourceId, onClose }) {
  const { state, dispatch } = useStore()
  const { articles, sources: feedStatus, mode } = useData()
  if (!sourceId) return <Sheet open={false} onClose={onClose} />
  const s = SOURCES_BY_ID[sourceId]
  const status = feedStatus.find((x) => x.id === s.id)
  const following = state.followedSources.includes(s.id)
  const muted = state.mutedSources.includes(s.id)
  const count = articles.filter((a) => a.sourceId === s.id).length

  return (
    <Sheet open onClose={onClose} title="Quellen-Steckbrief" subtitle="Rein objektive Angaben, keine Bewertung">
      <div className="mb-4 flex items-center gap-4">
        <SourceBadge sourceId={s.id} size="lg" />
        <div className="min-w-0">
          <p className="font-serif text-lg leading-tight text-ink">{s.name}</p>
          <div className="mt-1">
            <RegionTag region={s.region} />
          </div>
        </div>
      </div>
      <dl className="rounded-2xl border border-line px-4">
        <Fact label="Offizieller Name">{s.name}</Fact>
        <Fact label="Kürzel">
          <span className="font-mono">{s.id}</span>
        </Fact>
        <Fact label="Herkunftsland">{s.country}</Fact>
        <Fact label="Weltregion">{REGIONS[s.region].label}</Fact>
        <Fact label="Sprachraum">{s.languages.map((l) => LANGUAGE_LABELS[l]).join(', ')}</Fact>
        <Fact label="Eigentümerstruktur">
          <span className="block font-medium">{s.ownershipType}</span>
          <span className="block text-xs text-muted">{s.ownership}</span>
        </Fact>
        <Fact label="Gründungsjahr">
          {s.founded}
          {s.foundedNote && <span className="block text-xs text-muted">{s.foundedNote}</span>}
        </Fact>
        <Fact label="Paywall-Status">{PAYWALL_LABELS[s.paywall]}</Fact>
        <Fact label="Website">
          <a href={s.homepage} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="font-mono text-xs underline decoration-line underline-offset-2">
            {new URL(s.homepage).host}
          </a>
        </Fact>
        <Fact label="Meldungen im Feed">{count}</Fact>
        {mode === 'live' && (
          <Fact label="RSS-Feed">
            <span className="block">{status ? (status.ok ? 'Erreichbar' : 'Zurzeit nicht erreichbar') : '–'}</span>
            {s.feed && <span className="block max-w-[11rem] truncate font-mono text-[10px] text-muted">{new URL(s.feed).host}</span>}
          </Fact>
        )}
      </dl>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: 'toggleFollow', sourceId: s.id })}
          className={`rounded-full px-4 py-2.5 text-sm font-semibold ${following ? 'border border-line text-ink' : 'bg-ink text-paper'}`}
        >
          {following ? 'Entfolgen' : 'Folgen'}
        </button>
        <button type="button" onClick={() => dispatch({ type: 'toggleMute', sourceId: s.id })} className="rounded-full border border-line px-4 py-2.5 text-sm font-medium text-ink-soft">
          {muted ? 'Stummschaltung aufheben' : 'Stummschalten'}
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">Angaben im Prototyp ohne Gewähr; vor Produktivbetrieb redaktionell prüfen und mit Stand-Datum versehen.</p>
    </Sheet>
  )
}

/* ---------- Ordner zuweisen ---------- */

export function FolderSheet({ article, onClose }) {
  const { state, dispatch } = useStore()
  const [name, setName] = useState('')
  if (!article) return <Sheet open={false} onClose={onClose} />
  const bookmarked = Boolean(state.bookmarks[article.id])

  const create = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    dispatch({ type: 'createFolder', name, article })
    setName('')
  }

  return (
    <Sheet open onClose={onClose} title="Ordner zuweisen" subtitle={article.headline}>
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {state.folders.map((f) => {
          const active = f.articleIds.includes(article.id)
          return (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'toggleInFolder', folderId: f.id, article })}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                aria-pressed={active}
              >
                <span className="text-sm text-ink">{f.name}</span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-muted">{f.articleIds.length}</span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-md border ${active ? 'border-ink bg-ink text-paper' : 'border-line'}`}>
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
        {state.folders.length === 0 && <li className="px-4 py-3 text-sm text-muted">Noch keine Ordner.</li>}
      </ul>
      <form onSubmit={create} className="mt-3 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Neuer Ordner, z. B. „Klima“"
          aria-label="Name des neuen Ordners"
          className="min-w-0 flex-1 rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-ink/50"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper disabled:opacity-40" disabled={!name.trim()}>
          <FolderPlus className="h-4 w-4" /> Anlegen
        </button>
      </form>
      <p className="mt-3 text-[11px] text-muted">
        {bookmarked ? 'Der Artikel ist als Lesezeichen gespeichert.' : 'Beim Zuweisen wird automatisch ein Lesezeichen gesetzt.'} Alles bleibt lokal auf diesem Gerät.
      </p>
    </Sheet>
  )
}

/* ---------- Filter ---------- */

export function FilterSheet({ open, onClose }) {
  const { dispatch } = useStore()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter & Anti-Filterblase"
      subtitle="Du entscheidest – kein Algorithmus im Hintergrund"
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={() => dispatch({ type: 'resetFilters' })} className="flex-1 rounded-full border border-line px-4 py-2.5 text-sm text-ink-soft">
            Zurücksetzen
          </button>
          <button type="button" onClick={onClose} className="flex-1 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper">
            Fertig
          </button>
        </div>
      }
    >
      <FilterControls />
    </Sheet>
  )
}

/* ---------- Impressum & Datenschutz ---------- */

export function LegalSheet({ kind, onClose }) {
  if (!kind) return <Sheet open={false} onClose={onClose} />
  if (kind === 'imprint') {
    return (
      <Sheet open onClose={onClose} title="Impressum" subtitle="Geschlossenes, privates Angebot">
        <div className="space-y-3 text-sm leading-relaxed text-ink-soft">
          <p className="rounded-xl bg-accent-soft p-3 text-xs">
            Perspektiv ist ein privater, nicht-kommerzieller Prototyp, der nur einem geschlossenen, per Zugangsschutz freigegebenen Personenkreis zur Verfügung steht. Vor einer öffentlichen Freigabe sind hier Angaben nach § 5 DDG bzw. § 18 MStV zu ergänzen.
          </p>
          <p className="text-xs text-muted">
            Hinweis: Perspektiv zeigt nur Schlagzeilen aus den öffentlich angebotenen RSS-Feeds der Verlage und verlinkt auf deren Originalartikel. Rechte an den Schlagzeilen liegen bei den jeweiligen Verlagen; deutsche Fassungen sind automatische Übersetzungen ohne redaktionelle Bearbeitung. Für die Inhalte der verlinkten Seiten sind deren Betreiber verantwortlich. Quellenkürzel sind rein typografische Kennzeichnungen und keine Verlagslogos.
          </p>
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet open onClose={onClose} title="Datenschutzerklärung" subtitle="Local-First: Deine Daten verlassen dein Gerät nicht">
      <div className="space-y-4 text-sm leading-relaxed text-ink-soft">
        <div className="rounded-xl bg-accent-soft p-3 text-xs leading-relaxed">
          <p className="mb-1 font-semibold text-ink">Kurzfassung</p>
          Kein Konto, kein Server, kein Tracking, keine Analyse-Skripte, keine Cookies, keine externen Schriften. Alles, was du in der App einstellst, wird nur im lokalen Speicher deines Browsers abgelegt.
        </div>
        <section>
          <h3 className="mb-1 font-semibold text-ink">1. Welche Daten werden gespeichert?</h3>
          <p>
            Im <span className="font-mono text-xs">localStorage</span> unter dem Schlüssel <span className="font-mono text-xs">{STORAGE_KEY}</span>: Lesezeichen, Ordner, gefolgte und stummgeschaltete Quellen, Filter-Einstellungen, Darstellungsmodus sowie eine Leseliste (Artikel-ID, Quelle, Region, Zeitpunkt) für deine private Statistik.
          </p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-ink">2. Wer hat Zugriff?</h3>
          <p>Nur du auf diesem Gerät und in diesem Browser. Es findet keine Übertragung an den Anbieter oder Dritte statt. Die Statistik wird vollständig lokal berechnet. Die Speicherung im Browser ist für die von dir genutzten Funktionen unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG) und erfolgt ohne Cookies.</p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-ink">3. Hosting & Nachrichtendaten</h3>
          <p>
            Die Online-Version ist ein geschlossenes Angebot für freigegebene Personen. Sie wird über Cloudflare Pages ausgeliefert und mit Cloudflare Access geschützt (Cloudflare Inc., USA; zertifiziert nach dem EU-US Data Privacy Framework). Für die Anmeldung verarbeitet Cloudflare deine E-Mail-Adresse und einen Einmal-Code; beim Aufruf fallen technisch notwendige Verbindungsdaten (z. B. IP-Adresse) in Server-Logs an. Die Nachrichten lädt die App als Datei <span className="font-mono text-xs">feeds.json</span> vom selben Server; die RSS-Feeds der Verlage werden zentral abgerufen, sodass Verlage keine Daten von dir erhalten. Schlagzeilen werden zentral über DeepL (DeepL SE, Köln) übersetzt; dabei werden ausschließlich die öffentlichen Schlagzeilen übermittelt, keine Daten von dir.
          </p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-ink">4. Externe Links</h3>
          <p>
            Erst wenn du „Beim Verlag lesen“ wählst, öffnet dein Browser die Website des Verlags. Ab dann gelten dessen Datenschutzbestimmungen. Perspektiv übermittelt dabei keinen Referrer.
          </p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-ink">5. Deine Rechte</h3>
          <p>Unter „Profil → Daten & Datenschutz“ kannst du alle Daten als JSON exportieren (Art. 20 DSGVO), importieren oder vollständig löschen (Art. 17 DSGVO).</p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-ink">6. Verantwortlicher</h3>
          <p>Privater Betreiber dieses geschlossenen Prototyps. Kontakt über die Person, die dir den Zugang freigegeben hat.</p>
        </section>
      </div>
    </Sheet>
  )
}
