import { useEffect } from 'react'

type SeoInput = {
  title: string
  description: string
}

function upsertMeta(name: string, content: string, key: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(key, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function useSeo({ title, description }: SeoInput) {
  useEffect(() => {
    document.title = title

    upsertMeta('description', description)
    upsertMeta('og:title', title, 'property')
    upsertMeta('og:description', description, 'property')
    upsertMeta('og:type', 'website', 'property')
    upsertMeta('og:locale', 'tr_TR', 'property')
    upsertMeta('twitter:card', 'summary')
    upsertMeta('twitter:title', title)
    upsertMeta('twitter:description', description)

    const currentUrl = window.location.href
    upsertMeta('og:url', currentUrl, 'property')

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = currentUrl
  }, [description, title])
}
