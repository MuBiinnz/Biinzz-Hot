export interface ItemNavigasi {
  href: string
  label: string
  /** Awalan path lain yang termasuk bagian ini (mis. detail artikel di bawah Berita). */
  awalan?: string[]
}

/** Navigasi utama. HANYA halaman yang sudah ada (R-24). */
export const NAVIGASI_SITUS: ItemNavigasi[] = [
  { href: '/', label: 'Beranda' },
  { href: '/berita', label: 'Berita', awalan: ['/berita/', '/kategori/', '/tag/', '/penulis/'] },
  { href: '/layanan', label: 'Layanan', awalan: ['/layanan/'] },
  { href: '/portofolio', label: 'Portofolio', awalan: ['/portofolio/'] },
  { href: '/kontak', label: 'Kontak' },
]

/** Menu lengkap: "Tentang" hanya muncul bila halamannya sudah terbit (tanpa tautan ke 404). */
export function navigasiSitus(tentangTerbit: boolean): ItemNavigasi[] {
  if (!tentangTerbit) return NAVIGASI_SITUS
  // Tentang disisipkan sebelum Kontak.
  return [
    ...NAVIGASI_SITUS.slice(0, -1),
    { href: '/tentang', label: 'Tentang' },
    NAVIGASI_SITUS.at(-1)!,
  ]
}

/**
 * Nilai aria-current: 'page' untuk halaman itu sendiri, 'true' untuk halaman di dalam
 * bagiannya (mis. artikel di bawah Berita), undefined bila tidak terkait.
 */
export function ariaCurrent(pathname: string, item: ItemNavigasi): 'page' | 'true' | undefined {
  if (pathname === item.href) return 'page'
  return item.awalan?.some((a) => pathname.startsWith(a)) ? 'true' : undefined
}
