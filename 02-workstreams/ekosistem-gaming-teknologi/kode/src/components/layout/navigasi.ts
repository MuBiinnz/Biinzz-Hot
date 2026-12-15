export interface ItemNavigasi {
  href: string
  label: string
  /** Awalan path lain yang termasuk bagian ini (mis. detail artikel di bawah Berita). */
  awalan?: string[]
}

/**
 * Navigasi utama. HANYA halaman yang sudah ada (R-24): Layanan, Portofolio, dan Kontak
 * ditambahkan di sini saat dibangun di W2.
 */
export const NAVIGASI_SITUS: ItemNavigasi[] = [
  { href: '/', label: 'Beranda' },
  { href: '/berita', label: 'Berita', awalan: ['/berita/', '/kategori/', '/tag/', '/penulis/'] },
]

/**
 * Nilai aria-current: 'page' untuk halaman itu sendiri, 'true' untuk halaman di dalam
 * bagiannya (mis. artikel di bawah Berita), undefined bila tidak terkait.
 */
export function ariaCurrent(pathname: string, item: ItemNavigasi): 'page' | 'true' | undefined {
  if (pathname === item.href) return 'page'
  return item.awalan?.some((a) => pathname.startsWith(a)) ? 'true' : undefined
}
