import type { MetadataRoute } from 'next'
import { ambilEntriSitemap } from '@/lib/data'
import { urlAbsolut } from '@/lib/seo'

// Data berubah kapan saja; jangan di-cache saat build.
export const dynamic = 'force-dynamic'

const STATIS = ['/', '/produk', '/berita', '/jasa-web', '/tentang', '/kontak', '/faq', '/daftar']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { artikel, produk, developer, penulis } = await ambilEntriSitemap()
  const dari = (prefix: string, e: { slug: string; diperbarui: string }[]) =>
    e.map((x) => ({ url: urlAbsolut(`${prefix}/${x.slug}`), lastModified: new Date(x.diperbarui) }))
  return [
    ...STATIS.map((p) => ({ url: urlAbsolut(p) })),
    ...dari('/berita', artikel),
    ...dari('/produk', produk),
    ...dari('/developer', developer),
    ...dari('/penulis', penulis),
  ]
}
