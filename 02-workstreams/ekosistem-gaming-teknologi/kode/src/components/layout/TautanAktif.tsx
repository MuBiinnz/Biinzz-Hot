'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { ariaCurrent, type ItemNavigasi } from './navigasi'

/** Tautan navigasi desktop; halaman aktif ditandai garis aksen + aria-current (bukan warna saja). */
export function TautanAktif({ item }: { item: ItemNavigasi }) {
  return (
    <Link
      href={item.href}
      aria-current={ariaCurrent(usePathname(), item)}
      className="inline-flex min-h-11 items-center border-b-[3px] border-transparent px-1 font-semibold transition-colors hover:border-garis-kontrol aria-[current=page]:border-aksen aria-[current=true]:border-aksen"
    >
      {item.label}
    </Link>
  )
}
