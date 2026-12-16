import Image from 'next/image'
import Link from 'next/link'

import type { KunciSlot } from '@/domain/iklan/konstanta'
import { kelas } from '@/lib/kelas'
import { ambilIklanSlot, type IklanTayang } from '@/lib/iklan/tayang'

import { PemantauIklan } from './PemantauIklan'

/**
 * Slot iklan (TDD §6.3). Tanpa iklan eligible, tidak ada elemen yang dirender (tanpa ruang kosong).
 * Saat ada iklan, ukurannya tetap dari rasio slot, jadi gambar yang dimuat tidak menggeser tata letak.
 */
export async function SlotIklan({ kunci, className }: { kunci: KunciSlot; className?: string }) {
  const iklan = await ambilIklanSlot(kunci)
  return iklan ? <KotakIklan iklan={iklan} className={className} /> : null
}

/** Tampilan satu iklan terpilih (dipakai langsung bila halaman perlu tahu dulu ada/tidaknya iklan). */
export function KotakIklan({ iklan, className }: { iklan: IklanTayang; className?: string }) {
  return (
    <aside
      aria-label={iklan.label}
      data-slot-iklan={iklan.slotKey}
      className={kelas('mx-auto w-full', className)}
      style={{ maxWidth: iklan.width }}
    >
      <p className="mb-1 flex items-baseline justify-between gap-3 text-xs text-teks-redup">
        <span className="font-semibold uppercase tracking-wide">{iklan.label}</span>
        {iklan.kebijakan && (
          <Link
            href="/kebijakan-iklan"
            className="py-1 underline underline-offset-2 hover:text-teks focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Tentang iklan
          </Link>
        )}
      </p>
      <PemantauIklan token={iklan.token}>
        <a
          href={`/api/iklan/klik/${iklan.token}`}
          rel="sponsored noopener noreferrer"
          className="block overflow-hidden rounded-sm border border-garis focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ aspectRatio: `${iklan.width} / ${iklan.height}` }}
        >
          <Image
            src={iklan.gambar}
            alt={iklan.alt}
            width={iklan.width}
            height={iklan.height}
            sizes={`(min-width: ${iklan.width}px) ${iklan.width}px, 100vw`}
            className="h-full w-full object-cover"
          />
        </a>
      </PemantauIklan>
    </aside>
  )
}
