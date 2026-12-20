import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, Trash2, ShieldCheck, Sun, Moon, Info, Compass } from 'lucide-react'
import { RegionDonut, WeekBars } from '../components/Charts'
import FilterControls from '../components/FilterControls'
import { Panel, RegionTag, SectionTitle, Segmented, SourceBadge } from '../components/ui'
import { SOURCES, SOURCES_BY_ID } from '../data/sources'
import { REGIONS } from '../data/taxonomy'
import { toPercentages, weeklyStats } from '../lib/feed'
import { STORAGE_KEY, useStore } from '../state/store'
import { useUI } from '../state/ui'

function distributionSentence(stats) {
  if (!stats.total) return 'Noch keine Lesevorgänge in den letzten 7 Tagen.'
  const used = stats.regionShares.filter((s) => s.count)
  const pcts = toPercentages(stats.regionShares.map((s) => s.share))
  const parts = stats.regionShares
    .map((s, i) => ({ ...s, pct: pcts[i] }))
    .filter((s) => s.count)
    .sort((a, b) => b.pct - a.pct)
    .map((s) => `${s.pct} % ${REGIONS[s.region].label}`)
  return used.length ? `Deine Verteilung: ${parts.join(', ')}` : ''
}

function StatsPanel() {
  const { state, dispatch } = useStore()
  const ui = useUI()
  const stats = weeklyStats(state.readLog)
  const dominantShare = stats.dominant ? stats.dominant.share : 0

  return (
    <Panel className="space-y-5">
      <div>
        <p className="font-serif text-lg leading-snug text-ink">{distributionSentence(stats)}</p>
        <p className="mt-1 text-xs text-muted">Letzte 7 Tage · berechnet aus im Reader geöffneten oder als gelesen markierten Artikeln · nur auf diesem Gerät.</p>
      </div>

      <RegionDonut shares={stats.regionShares} total={stats.total} />

      {stats.total > 0 && stats.missingRegions.length > 0 && (
        <div className="rounded-xl bg-accent-soft p-3 text-xs leading-relaxed text-ink-soft">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <Compass className="h-4 w-4" /> Perspektiven-Hinweis
          </p>
          <p className="mt-1">
            Diese Woche noch nichts gelesen aus: {stats.missingRegions.map((r) => REGIONS[r].label).join(', ')}.
            {dominantShare >= 0.6 && ` ${Math.round(dominantShare * 100)} % deiner Lektüre stammen aus ${REGIONS[stats.dominant.region].label}.`}
          </p>
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'setFilter', key: 'regions', value: stats.missingRegions })
              ui.goTo('feed')
            }}
            className="mt-2 rounded-full border border-ink/20 px-3 py-1 font-medium text-ink"
          >
            Diese Regionen im Feed zeigen
          </button>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-medium text-ink">Lesevorgänge pro Tag</p>
        <WeekBars days={stats.byDay} />
      </div>

      {stats.bySource.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-ink">Nach Quelle</p>
          <ul className="space-y-1.5">
            {stats.bySource.map((s) => (
              <li key={s.sourceId} className="flex items-center gap-2 text-xs">
                <span className="w-10 font-mono font-semibold text-ink">{s.sourceId}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
                  <div className="h-full rounded-full bg-ink-soft/60" style={{ width: `${(s.count / stats.bySource[0].count) * 100}%` }} />
                </div>
                <span className="w-6 text-right font-mono text-ink-soft tabular-nums">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="text-xs">
        <summary className="cursor-pointer text-muted hover:text-ink">Als Tabelle anzeigen</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-medium">Region</th>
              <th className="py-1 text-right font-medium">Artikel</th>
              <th className="py-1 text-right font-medium">Anteil</th>
            </tr>
          </thead>
          <tbody className="text-ink">
            {stats.regionShares.map((s, i) => (
              <tr key={s.region} className="border-t border-line">
                <td className="py-1">{REGIONS[s.region].label}</td>
                <td className="py-1 text-right font-mono">{s.count}</td>
                <td className="py-1 text-right font-mono">{toPercentages(stats.regionShares.map((x) => x.share))[i]} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Panel>
  )
}

function SourcesPanel() {
  const { state, dispatch } = useStore()
  const ui = useUI()
  return (
    <Panel className="p-0">
      <ul className="divide-y divide-line">
        {SOURCES.map((s) => {
          const following = state.followedSources.includes(s.id)
          const muted = state.mutedSources.includes(s.id)
          return (
            <li key={s.id} className={`flex items-center gap-3 px-4 py-3 ${muted ? 'opacity-60' : ''}`}>
              <SourceBadge sourceId={s.id} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ink">{s.name}</p>
                <div className="mt-0.5">
                  <RegionTag region={s.region} />
                </div>
              </div>
              <button type="button" onClick={() => ui.openSource(s.id)} className="rounded-full p-1.5 text-muted hover:text-ink" aria-label={`Steckbrief ${s.name}`}>
                <Info className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'toggleMute', sourceId: s.id })}
                aria-pressed={muted}
                className={`rounded-full border px-2.5 py-1 text-[11px] ${muted ? 'border-ink text-ink' : 'border-line text-muted'}`}
              >
                {muted ? 'Stumm' : 'Stumm­schalten'}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'toggleFollow', sourceId: s.id })}
                aria-pressed={following}
                className={`w-[4.6rem] rounded-full px-2.5 py-1 text-[11px] font-semibold ${following ? 'border border-line text-ink' : 'bg-ink text-paper'}`}
              >
                {following ? 'Gefolgt' : 'Folgen'}
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function DataPanel() {
  const { state, dispatch } = useStore()
  const fileRef = useRef(null)
  const [message, setMessage] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const json = JSON.stringify(state, null, 2)
  const bytes = new Blob([JSON.stringify(state)]).size

  const exportData = () => {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `perspektiv-daten-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Export erstellt – die Datei liegt in deinem Download-Ordner.')
  }

  const importData = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (parsed?.schemaVersion !== 1) throw new Error('schema')
      dispatch({ type: 'replaceState', state: parsed })
      setMessage('Import erfolgreich. Ungültige Felder wurden verworfen.')
    } catch {
      setMessage('Import fehlgeschlagen: Die Datei entspricht nicht dem Schema news_app_state_v1.')
    }
  }

  return (
    <Panel className="space-y-4">
      <div className="flex items-start gap-3 text-xs leading-relaxed text-ink-soft">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <p>
          Alle Daten liegen ausschließlich in deinem Browser unter <span className="font-mono">{STORAGE_KEY}</span> ({(bytes / 1024).toFixed(1)} KB). Kein Konto, kein Server, kein Tracking.
          <br />
          <span className="text-muted">Zuletzt geändert: {new Date(state.updatedAt).toLocaleString('de-DE')}</span>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={exportData} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-3 py-2.5 text-xs font-semibold text-paper">
          <Download className="h-4 w-4" /> JSON exportieren
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2.5 text-xs font-medium text-ink">
          <Upload className="h-4 w-4" /> Importieren
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importData} />
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'clearReadLog' })
            setMessage('Lesestatistik gelöscht.')
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2.5 text-xs font-medium text-ink"
        >
          <RotateCcw className="h-4 w-4" /> Statistik leeren
        </button>
        <button
          type="button"
          onClick={() => {
            if (!confirmReset) return setConfirmReset(true)
            dispatch({ type: 'reset' })
            setConfirmReset(false)
            setMessage('Alle lokalen Daten wurden zurückgesetzt.')
          }}
          onBlur={() => setConfirmReset(false)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-semibold ${confirmReset ? 'bg-ink text-paper' : 'border border-line text-ink'}`}
        >
          <Trash2 className="h-4 w-4" /> {confirmReset ? 'Wirklich alles löschen?' : 'Alles zurücksetzen'}
        </button>
      </div>
      {message && (
        <p role="status" className="text-xs text-ink-soft">
          {message}
        </p>
      )}
      <details className="text-xs">
        <summary className="cursor-pointer text-muted hover:text-ink">Gespeicherte Rohdaten ansehen (JSON)</summary>
        <pre className="no-scrollbar mt-2 max-h-64 overflow-auto rounded-xl bg-paper p-3 font-mono text-[10px] leading-relaxed text-ink-soft">{json}</pre>
      </details>
    </Panel>
  )
}

export default function ProfileView() {
  const { state, dispatch } = useStore()
  const ui = useUI()
  const followed = state.followedSources.filter((id) => SOURCES_BY_ID[id]).length

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 px-4 pt-4 pb-3 backdrop-blur-md">
        <h1 className="font-serif text-2xl leading-none text-ink">Profil</h1>
        <p className="mt-1 text-xs text-muted">
          Lokal · {followed} Quellen gefolgt · {Object.keys(state.bookmarks).length} Lesezeichen
        </p>
      </header>

      <div className="space-y-6 px-4 py-4">
        <section>
          <SectionTitle>Private Wochenauswertung</SectionTitle>
          <StatsPanel />
        </section>

        <section>
          <SectionTitle
            action={
              <button type="button" onClick={() => dispatch({ type: 'resetFilters' })} className="text-[11px] text-muted hover:text-ink">
                Zurücksetzen
              </button>
            }
          >
            Anti-Filterblase & Filter
          </SectionTitle>
          <Panel>
            <FilterControls />
          </Panel>
        </section>

        <section>
          <SectionTitle>Quellen · Folgen & Stummschalten</SectionTitle>
          <SourcesPanel />
        </section>

        <section>
          <SectionTitle>Darstellung</SectionTitle>
          <Panel className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm text-ink">
              {state.settings.theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} Erscheinungsbild
            </span>
            <Segmented
              label="Erscheinungsbild"
              value={state.settings.theme}
              onChange={(theme) => dispatch({ type: 'setTheme', theme })}
              options={[
                { value: 'light', label: 'Hell' },
                { value: 'dark', label: 'Gedämpft' },
              ]}
            />
          </Panel>
        </section>

        <section>
          <SectionTitle>Daten & Datenschutz</SectionTitle>
          <DataPanel />
        </section>

        <footer className="space-y-2 pt-2 pb-4 text-center">
          <div className="flex justify-center gap-4 text-xs">
            <button type="button" onClick={() => ui.openLegal('imprint')} className="text-ink-soft underline decoration-line underline-offset-4 hover:text-ink">
              Impressum
            </button>
            <button type="button" onClick={() => ui.openLegal('privacy')} className="text-ink-soft underline decoration-line underline-offset-4 hover:text-ink">
              Datenschutzerklärung
            </button>
          </div>
          <p className="font-mono text-[10px] tracking-wide text-muted uppercase">Keine Cookies · Kein Tracking · Kein Server</p>
          <p className="text-[10px] text-muted">
            Schlagzeilen © der jeweiligen Verlage · deutsche Schlagzeilen automatisch übersetzt (DeepL) ·{' '}
            <a href="./third-party-licenses.txt" target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2">
              Open-Source-Lizenzen
            </a>
          </p>
        </footer>
      </div>
    </div>
  )
}
