import { useState } from 'react'
import { Bookmark, FolderMinus, FolderPlus, Pencil, Trash2, Check, X } from 'lucide-react'
import CompactArticle from '../components/CompactArticle'
import { Chip } from '../components/ui'
import { useArticleLookup } from '../state/data'
import { useStore } from '../state/store'

export default function SavedView() {
  const { state, dispatch } = useStore()
  const lookup = useArticleLookup()
  const [active, setActive] = useState('all')
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [name, setName] = useState('')

  const folder = state.folders.find((f) => f.id === active)
  const current = folder ? 'folder' : 'all'

  const bookmarked = Object.entries(state.bookmarks)
    .sort((a, b) => new Date(b[1]) - new Date(a[1]))
    .map(([id]) => lookup(id))
    .filter(Boolean)
  const list = folder ? folder.articleIds.map((id) => lookup(id)).filter(Boolean) : bookmarked

  const selectFolder = (id) => {
    setActive(id)
    setRenaming(false)
    setConfirmDelete(false)
  }

  const submitCreate = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    dispatch({ type: 'createFolder', name })
    setName('')
    setCreating(false)
  }

  const submitRename = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    dispatch({ type: 'renameFolder', folderId: folder.id, name })
    setRenaming(false)
  }

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="px-4 pt-4 pb-2">
          <h1 className="font-serif text-2xl leading-none text-ink">Gespeichert</h1>
          <p className="mt-1 text-xs text-muted">Lesezeichen & eigene Ordner – nur auf diesem Gerät.</p>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5">
          <Chip active={current === 'all'} onClick={() => selectFolder('all')}>
            <Bookmark className="h-3.5 w-3.5" /> Alle <span className="font-mono opacity-70">{bookmarked.length}</span>
          </Chip>
          {state.folders.map((f) => (
            <Chip key={f.id} active={active === f.id} onClick={() => selectFolder(f.id)}>
              {f.name} <span className="font-mono opacity-70">{f.articleIds.length}</span>
            </Chip>
          ))}
          <Chip
            active={creating}
            onClick={() => {
              setCreating((v) => !v)
              setName('')
            }}
          >
            <FolderPlus className="h-3.5 w-3.5" /> Ordner
          </Chip>
        </div>
      </header>

      <div className="space-y-3 px-4 py-4">
        {creating && (
          <form onSubmit={submitCreate} className="flex gap-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Name des Ordners"
              aria-label="Name des neuen Ordners"
              className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink outline-none placeholder:text-muted focus:border-ink/50"
            />
            <button type="submit" disabled={!name.trim()} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper disabled:opacity-40">
              Anlegen
            </button>
          </form>
        )}

        {folder && (
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2">
            {renaming ? (
              <form onSubmit={submitRename} className="flex flex-1 items-center gap-2">
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  aria-label="Neuer Ordnername"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-sm text-ink outline-none"
                />
                <button type="submit" className="rounded-full p-1.5 text-ink" aria-label="Speichern">
                  <Check className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setRenaming(false)} className="rounded-full p-1.5 text-muted" aria-label="Abbrechen">
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <>
                <p className="flex-1 truncate text-sm font-semibold text-ink">{folder.name}</p>
                <button
                  type="button"
                  onClick={() => {
                    setName(folder.name)
                    setRenaming(true)
                    setConfirmDelete(false)
                  }}
                  className="rounded-full p-1.5 text-ink-soft hover:bg-paper"
                  aria-label="Ordner umbenennen"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'deleteFolder', folderId: folder.id })
                      selectFolder('all')
                    }}
                    className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-paper"
                  >
                    Wirklich löschen?
                  </button>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-full p-1.5 text-ink-soft hover:bg-paper" aria-label="Ordner löschen">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {list.map((a) => (
          <CompactArticle
            key={a.id}
            article={a}
            trailing={
              folder && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'toggleInFolder', folderId: folder.id, article: a })}
                  className="rounded-full p-1.5 text-ink-soft hover:bg-paper hover:text-ink"
                  aria-label={`Aus Ordner „${folder.name}“ entfernen`}
                  title="Aus Ordner entfernen"
                >
                  <FolderMinus className="h-4 w-4" />
                </button>
              )
            }
          />
        ))}

        {list.length === 0 && (
          <div className="rounded-3xl border border-dashed border-line p-8 text-center">
            <p className="font-serif text-lg text-ink">{folder ? 'Dieser Ordner ist leer' : 'Noch keine Lesezeichen'}</p>
            <p className="mt-1 text-sm text-muted">
              {folder ? 'Weise Artikel im Feed über das Ordner-Symbol zu.' : 'Tippe im Feed auf das Lesezeichen-Symbol, um Artikel zu speichern.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
