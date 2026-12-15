import type { ReactNode } from 'react'

import { kelas } from '@/lib/kelas'

type Nada = 'netral' | 'aksen' | 'sukses' | 'bahaya'

const NADA: Record<Nada, string> = {
  netral: 'border-garis-kontrol text-teks-redup',
  aksen: 'border-aksen bg-aksen-lembut text-teks',
  sukses: 'border-sukses text-sukses',
  bahaya: 'border-bahaya text-bahaya',
}

/** Label status nyata saja, mis. "Segera hadir" atau "Bersponsor" (R-09). */
export function Lencana({ nada = 'netral', children }: { nada?: Nada; children: ReactNode }) {
  return (
    <span
      className={kelas(
        'inline-flex items-center rounded-sm border px-2 py-0.5 text-sm font-semibold',
        NADA[nada],
      )}
    >
      {children}
    </span>
  )
}
