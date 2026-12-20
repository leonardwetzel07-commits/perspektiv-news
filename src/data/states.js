/** Bundesländer für den Deutschland-Modus. `slug` = Pfad der Regional-Seite bei tagesschau.de. */
export const STATES = [
  { code: 'BW', name: 'Baden-Württemberg', slug: 'badenwuerttemberg' },
  { code: 'BY', name: 'Bayern', slug: 'bayern' },
  { code: 'BE', name: 'Berlin', slug: 'berlin' },
  { code: 'BB', name: 'Brandenburg', slug: 'brandenburg' },
  { code: 'HB', name: 'Bremen', slug: 'bremen' },
  { code: 'HH', name: 'Hamburg', slug: 'hamburg' },
  { code: 'HE', name: 'Hessen', slug: 'hessen' },
  { code: 'MV', name: 'Mecklenburg-Vorpommern', slug: 'mecklenburgvorpommern' },
  { code: 'NI', name: 'Niedersachsen', slug: 'niedersachsen' },
  { code: 'NW', name: 'Nordrhein-Westfalen', slug: 'nordrheinwestfalen' },
  { code: 'RP', name: 'Rheinland-Pfalz', slug: 'rheinlandpfalz' },
  { code: 'SL', name: 'Saarland', slug: 'saarland' },
  { code: 'SN', name: 'Sachsen', slug: 'sachsen' },
  { code: 'ST', name: 'Sachsen-Anhalt', slug: 'sachsenanhalt' },
  { code: 'SH', name: 'Schleswig-Holstein', slug: 'schleswigholstein' },
  { code: 'TH', name: 'Thüringen', slug: 'thueringen' },
]
export const STATES_BY_CODE = Object.fromEntries(STATES.map((s) => [s.code, s]))
