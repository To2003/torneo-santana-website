import type { MetadataRoute } from 'next'

// El panel y las páginas privadas de los capitanes no se indexan (además del
// noindex de cada página y de la cabecera X-Robots-Tag de proxy.ts)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/equipo/'] },
  }
}
