import { useEffect } from 'react'

export type SeoConfig = {
  title: string
  description: string
  path?: string
  noindex?: boolean
  ogType?: 'website' | 'product'
  ogImage?: string
  structuredData?: Record<string, unknown> | Record<string, unknown>[]
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function useSeo(config: SeoConfig) {
  useEffect(() => {
    const fullTitle = config.title.includes('NOVAMART') ? config.title : `${config.title} | NOVAMART`
    document.title = fullTitle

    const origin = window.location.origin
    const base = import.meta.env.BASE_URL || '/'
    const cleanPath = (config.path || '/').replace(/^\/+/, '')
    const canonical = `${origin}${base}#/${cleanPath}`
    const ogImg = config.ogImage || `${origin}${base}images/headphones.jpg`

    upsertMeta('name', 'description', config.description)
    upsertMeta('name', 'robots', config.noindex ? 'noindex, nofollow' : 'index, follow')
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', config.description)
    upsertMeta('property', 'og:type', config.ogType || 'website')
    upsertMeta('property', 'og:url', canonical)
    upsertMeta('property', 'og:image', ogImg)
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', config.description)
    upsertMeta('name', 'twitter:image', ogImg)
    upsertCanonical(canonical)

    const existingScript = document.getElementById('novamart-structured-data')
    if (config.structuredData) {
      const script = existingScript || document.createElement('script')
      script.id = 'novamart-structured-data'
      script.setAttribute('type', 'application/ld+json')
      script.textContent = JSON.stringify(config.structuredData)
      if (!existingScript) document.head.appendChild(script)
    } else if (existingScript) {
      existingScript.remove()
    }
  }, [config.title, config.description, config.path, config.noindex, config.ogType, config.ogImage, config.structuredData])
}
