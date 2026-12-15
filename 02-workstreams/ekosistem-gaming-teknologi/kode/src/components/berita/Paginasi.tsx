import Link from 'next/link'

interface Props {
  /** Path daftar, mis. `/berita`, `/kategori/roblox`, atau `/cari?q=gta`. */
  dasar: string
  halaman: number
  totalHalaman: number
}

export const hrefHalaman = (dasar: string, n: number) =>
  n <= 1 ? dasar : `${dasar}${dasar.includes('?') ? '&' : '?'}halaman=${n}`

const kelasTautan =
  'inline-flex min-h-11 items-center rounded-sm border border-garis-kontrol px-4 font-display font-semibold transition-colors hover:border-teks hover:bg-permukaan'

/** Paginasi sebelum/berikutnya. Tombol yang tidak berlaku tidak dirender (tanpa kontrol mati). */
export function Paginasi({ dasar, halaman, totalHalaman }: Props) {
  if (totalHalaman <= 1) return null
  return (
    <nav aria-label="Paginasi" className="mt-10 flex items-center justify-between gap-4">
      <div>
        {halaman > 1 && (
          <Link href={hrefHalaman(dasar, halaman - 1)} rel="prev" className={kelasTautan}>
            ← Sebelumnya
          </Link>
        )}
      </div>
      <p className="text-teks-redup" aria-current="page">
        Halaman {halaman} dari {totalHalaman}
      </p>
      <div>
        {halaman < totalHalaman && (
          <Link href={hrefHalaman(dasar, halaman + 1)} rel="next" className={kelasTautan}>
            Berikutnya →
          </Link>
        )}
      </div>
    </nav>
  )
}
