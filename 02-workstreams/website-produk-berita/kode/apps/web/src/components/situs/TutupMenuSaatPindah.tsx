'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Menutup menu <details> mobile setelah pindah halaman (layout tidak dipasang ulang saat navigasi klien). */
export function TutupMenuSaatPindah({ idMenu }: { idMenu: string }) {
  const path = usePathname()
  useEffect(() => {
    document.getElementById(idMenu)?.removeAttribute('open')
  }, [path, idMenu])
  return null
}
