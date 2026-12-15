import Link from 'next/link'

import type { Service } from '@/payload-types'

/** Kartu layanan bernomor (penanda HUD 01, 02, ...). Seluruh kartu bisa diklik. */
export function KartuLayanan({
  layanan,
  nomor,
  tingkatJudul: Judul = 'h2',
}: {
  layanan: Pick<Service, 'title' | 'slug' | 'summary'>
  nomor: number
  tingkatJudul?: 'h2' | 'h3'
}) {
  return (
    <div className="group relative flex h-full flex-col rounded-sm border border-garis bg-permukaan p-6 transition-colors hover:border-garis-kontrol">
      <span
        aria-hidden="true"
        className="potongan-hud inline-flex size-11 items-center justify-center bg-aksen font-display text-lg font-bold text-di-aksen"
      >
        {String(nomor).padStart(2, '0')}
      </span>
      <Judul className="mt-4 text-xl font-bold">
        <Link
          href={`/layanan/${layanan.slug}`}
          className="after:absolute after:inset-0 group-hover:underline"
        >
          {layanan.title}
        </Link>
      </Judul>
      <p className="mt-2 text-teks-redup">{layanan.summary}</p>
    </div>
  )
}
