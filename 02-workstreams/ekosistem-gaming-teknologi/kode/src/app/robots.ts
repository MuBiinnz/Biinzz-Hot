import type { MetadataRoute } from 'next'

import { urlSitus } from '@/lib/seo-situs'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cari'] },
    sitemap: urlSitus('/sitemap.xml'),
  }
}
