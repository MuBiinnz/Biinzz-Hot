import type { MetadataRoute } from 'next'
import { urlAbsolut } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    sitemap: urlAbsolut('/sitemap.xml'),
  }
}
