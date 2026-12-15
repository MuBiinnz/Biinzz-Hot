import type { ElementType, ReactNode } from 'react'

import { kelas } from '@/lib/kelas'

interface Props {
  as?: ElementType
  /** Tampilkan motif potongan HUD di sudut kanan atas. */
  hud?: boolean
  className?: string
  children: ReactNode
}

/** Permukaan konten. Hierarki dari warna permukaan + garis, tanpa bayangan (DESIGN.md). */
export function Kartu({ as: Elemen = 'div', hud = false, className, children }: Props) {
  return (
    <Elemen
      className={kelas(
        'relative rounded-sm border border-garis bg-permukaan p-5 sm:p-6',
        hud && 'sudut-hud',
        className,
      )}
    >
      {children}
    </Elemen>
  )
}
