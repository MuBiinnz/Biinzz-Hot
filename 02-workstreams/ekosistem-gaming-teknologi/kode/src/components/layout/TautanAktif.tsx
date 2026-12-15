'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Tautan navigasi desktop; halaman aktif ditandai garis aksen + aria-current (bukan warna saja). */
export function TautanAktif({ href, label }: { href: string; label: string }) {
  const aktif = usePathname() === href
  return (
    <Link
      href={href}
      aria-current={aktif ? 'page' : undefined}
      className="inline-flex min-h-11 items-center border-b-[3px] border-transparent px-1 font-semibold transition-colors hover:border-garis-kontrol aria-[current=page]:border-aksen"
    >
      {label}
    </Link>
  )
}
