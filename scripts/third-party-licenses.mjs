#!/usr/bin/env node
/** Schreibt die Lizenztexte aller in der ausgelieferten App enthaltenen Bibliotheken nach public/third-party-licenses.txt. */
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const BUNDLED = ['react', 'react-dom', 'scheduler', 'lucide-react', 'tailwindcss']

let out = 'Perspektiv – Lizenzen der verwendeten Open-Source-Bibliotheken\n\n'
for (const name of BUNDLED) {
  const dir = join('node_modules', name)
  const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  const file = (await readdir(dir)).find((f) => /^licen[cs]e/i.test(f))
  const text = file ? await readFile(join(dir, file), 'utf8') : `${pkg.license} (siehe ${pkg.homepage ?? pkg.repository?.url ?? 'npm'})`
  out += `${'='.repeat(72)}\n${name} ${pkg.version} – ${pkg.license}\n${'='.repeat(72)}\n${text.trim()}\n\n`
}
await writeFile(join('public', 'third-party-licenses.txt'), out)
console.log(`Lizenzhinweise für ${BUNDLED.length} Pakete geschrieben.`)
