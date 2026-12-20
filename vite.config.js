import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`            -> dist/            (klassischer Build)
// `npm run build:standalone` -> standalone/index.html (eine einzige Datei, per Doppelklick startbar)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'standalone' ? [viteSingleFile()] : [])],
  build: mode === 'standalone' ? { outDir: 'standalone', emptyOutDir: true } : undefined,
}))
