import { build } from 'esbuild'
import { cpSync, rmSync } from 'node:fs'

rmSync('dist', { recursive: true, force: true })

const common = { bundle: true, sourcemap: true, logLevel: 'info' }

await Promise.all([
  build({ ...common, entryPoints: ['src/main/main.ts'], outfile: 'dist/main.js', platform: 'node', format: 'esm', packages: 'external' }),
  // Electron loads preload scripts as CommonJS.
  build({ ...common, entryPoints: ['src/preload.ts'], outfile: 'dist/preload.cjs', platform: 'node', format: 'cjs', external: ['electron'] }),
  build({
    ...common,
    entryPoints: ['src/renderer/pet.ts', 'src/renderer/setup.ts', 'src/renderer/gallery.ts', 'src/renderer/ball.ts'],
    outdir: 'dist/ui',
    platform: 'browser',
    format: 'iife',
  }),
])

cpSync('static', 'dist/ui', { recursive: true })
