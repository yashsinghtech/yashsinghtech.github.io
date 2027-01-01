import { readFile, writeFile, mkdir, cp } from 'node:fs/promises'
import { join } from 'node:path'

// Keep the generated entry at the portfolio's requested GitHub Pages path.
const base = '/projects/dynamic-websites/novamart/'
await mkdir('bundles', { recursive: true })
await cp('dist/assets', 'bundles', { recursive: true })
const html = (await readFile('dist/app.html', 'utf8')).replaceAll(base + 'assets/', base + 'bundles/')
await writeFile('index.html', html)
