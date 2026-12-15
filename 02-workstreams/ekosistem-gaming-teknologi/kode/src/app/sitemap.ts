import type { MetadataRoute } from 'next'

import { urlSitus } from '@/lib/seo-situs'
import { ambilEntriSitemap } from '@/lib/sitemap'

// Dibuat per request agar build tidak bergantung pada DB; cache menyusul di PUB-09.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entri = await ambilEntriSitemap()
  return entri.map((e) => ({
    url: urlSitus(e.path),
    lastModified: e.diubah ? new Date(e.diubah) : undefined,
  }))
}
