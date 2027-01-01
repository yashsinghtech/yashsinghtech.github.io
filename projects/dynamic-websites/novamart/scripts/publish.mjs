import { readFile, readdir, writeFile, mkdir, cp, rm } from 'node:fs/promises'

const base = process.env.VITE_BASE_PATH || '/projects/dynamic-websites/novamart/'

// Copy static assets and SEO files into dist/ so dist/ works directly on Cloudflare Pages/Netlify/Vercel
await cp('images', 'dist/images', { recursive: true })
await cp('fonts', 'dist/fonts', { recursive: true })
await cp('mark.svg', 'dist/mark.svg')
await cp('robots.txt', 'dist/robots.txt')
await cp('sitemap.xml', 'dist/sitemap.xml')
await cp('dist/app.html', 'dist/index.html')
await writeFile('dist/_redirects', '/* /index.html 200\n', 'utf8')

if (base === '/projects/dynamic-websites/novamart/') {
  // Also keep the portfolio GitHub Pages subpath entry in sync (rewrite assets/ -> bundles/ in HTML, CSS, and JS)
  await rm('bundles', { recursive: true, force: true })
  await mkdir('bundles', { recursive: true })
  await cp('dist/assets', 'bundles', { recursive: true })
  for (const name of await readdir('bundles')) {
    if (!name.endsWith('.css') && !name.endsWith('.js')) continue
    const filePath = `bundles/${name}`
    const content = (await readFile(filePath, 'utf8'))
      .replaceAll(base + 'assets/', base + 'bundles/')
      .replaceAll('"assets/', '"bundles/')
    await writeFile(filePath, content, 'utf8')
  }
  const html = (await readFile('dist/app.html', 'utf8')).replaceAll(base + 'assets/', base + 'bundles/')
  await writeFile('index.html', html, 'utf8')
}
