export { STATES, STATES_BY_CODE } from './states.js'
import { Cpu, Handshake, Landmark, Leaf, Shield, TrendingUp, Waves } from 'lucide-react'

/**
 * Weltregionen. Die Farbcodierung wird für die generierten Karten-Grafiken
 * verwendet (keine Pressefotos).
 * Europa = Tiefblau, Nordamerika = Schiefergrau mit Rot-Akzent,
 * Asien-Pazifik = Smaragd/Petrol, Nahost = Ocker/Sand, Global = Graphit/Violett.
 */
export const REGIONS = {
  europe: {
    id: 'europe',
    label: 'Europa',
    short: 'EU',
    gradient: ['#0f1f4d', '#1e3a8a', '#3a5fb0'],
    accent: '#9db8ff',
    chart: '#2f5bb8',
    chartDark: '#5f8be0',
  },
  northamerica: {
    id: 'northamerica',
    label: 'Nordamerika',
    short: 'NA',
    gradient: ['#1f2630', '#3b4655', '#5a6676'],
    accent: '#e0605a',
    chart: '#c4473f',
    chartDark: '#e0675e',
  },
  asia: {
    id: 'asia',
    label: 'Asien-Pazifik',
    short: 'AP',
    gradient: ['#063b3a', '#0b6b63', '#1f8f7d'],
    accent: '#8ee6c9',
    chart: '#138a78',
    chartDark: '#2aa892',
  },
  mideast: {
    id: 'mideast',
    label: 'Nahost',
    short: 'NO',
    gradient: ['#5a3d12', '#a06a1e', '#d1a45a'],
    accent: '#f6dfb0',
    chart: '#b07e26',
    chartDark: '#b8893a',
  },
  global: {
    id: 'global',
    label: 'Global',
    short: 'GL',
    gradient: ['#1d1b2e', '#3d3760', '#655c92'],
    accent: '#c9c0ff',
    chart: '#8a5cc4',
    chartDark: '#a684e0',
  },
}

export const REGION_ORDER = ['europe', 'northamerica', 'asia', 'mideast', 'global']

/** Themenfelder: bestimmen Muster und Icon der generierten Grafik. */
export const TOPICS = {
  climate: { id: 'climate', label: 'Klima & Umwelt', icon: Leaf, pattern: 'waves' },
  ocean: { id: 'ocean', label: 'Meere & Ressourcen', icon: Waves, pattern: 'waves' },
  economy: { id: 'economy', label: 'Wirtschaft & Finanzen', icon: TrendingUp, pattern: 'grid' },
  tech: { id: 'tech', label: 'Technologie & Handel', icon: Cpu, pattern: 'circuit' },
  diplomacy: { id: 'diplomacy', label: 'Diplomatie', icon: Handshake, pattern: 'rings' },
  security: { id: 'security', label: 'Sicherheit', icon: Shield, pattern: 'diagonal' },
  politics: { id: 'politics', label: 'Innenpolitik', icon: Landmark, pattern: 'dots' },
}

export const LANGUAGE_LABELS = {
  de: 'Deutsch',
  en: 'Englisch',
  fr: 'Französisch',
}

export const PAYWALL_LABELS = {
  free: 'Frei zugänglich',
  metered: 'Metered (einige Artikel frei)',
  freemium: 'Teilweise kostenpflichtig',
  hard: 'Abonnement erforderlich',
}
