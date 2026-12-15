import Link from 'next/link'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { kelas } from '@/lib/kelas'

type Varian = 'utama' | 'sekunder' | 'hantu'

const DASAR =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-5 font-display text-base font-semibold transition-colors duration-150 active:translate-y-px disabled:opacity-55 aria-disabled:opacity-55'

const VARIAN: Record<Varian, string> = {
  // Isi aksen + potongan HUD; hover menambah garis bawah tebal (bukan sekadar beda warna).
  utama:
    'potongan-hud bg-aksen text-di-aksen hover:shadow-[inset_0_-3px_0_var(--warna-di-aksen)] focus-visible:outline-di-aksen',
  sekunder:
    'border border-garis-kontrol bg-permukaan text-teks hover:border-teks hover:shadow-[inset_0_-2px_0_var(--warna-teks)]',
  hantu: 'text-aksen-teks underline-offset-4 hover:underline',
}

interface Umum {
  varian?: Varian
  children: ReactNode
  className?: string
}

type SebagaiTombol = Umum & ComponentPropsWithoutRef<'button'> & { href?: undefined }
type SebagaiTautan = Umum &
  Omit<ComponentPropsWithoutRef<typeof Link>, 'className'> & { href: string }

/** Aksi = <button>, navigasi = <a href> (R-39). Tinggi minimal 44px (R-03). */
export function Tombol(props: SebagaiTombol | SebagaiTautan) {
  const { varian = 'utama', className, children } = props
  const kelasAkhir = kelas(DASAR, VARIAN[varian], className)

  if (props.href !== undefined) {
    const { varian: _v, className: _c, children: _ch, ...sisa } = props
    return (
      <Link {...sisa} className={kelasAkhir}>
        {children}
      </Link>
    )
  }

  const { varian: _v, className: _c, children: _ch, type = 'button', ...sisa } = props
  return (
    <button {...sisa} type={type} className={kelasAkhir}>
      {children}
    </button>
  )
}
