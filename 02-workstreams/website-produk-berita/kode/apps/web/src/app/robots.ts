import type { MetadataRoute } from 'next'
import { urlAbsolut } from '@/lib/seo'

// Memuat URL situs dari env saat request, bukan saat build.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    sitemap: urlAbsolut('/sitemap.xml'),
  }
}
