import { createContext, useContext } from 'react'

/** Steuert globale Sheets/Modals (Reader, Steckbrief, Ordner, Filter, Rechtliches). */
export const UIContext = createContext(null)

export function useUI() {
  const ctx = useContext(UIContext)
  if (!ctx) throw new Error('useUI muss innerhalb von <UIContext.Provider> verwendet werden')
  return ctx
}
