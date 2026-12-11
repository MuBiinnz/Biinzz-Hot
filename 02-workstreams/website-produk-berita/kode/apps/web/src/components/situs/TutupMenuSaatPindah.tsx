'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Menutup menu <details> mobile setelah pindah halaman (layout tidak dipasang ulang saat navigasi klien)
 * dan setelah mengetuk tautan apa pun di dalamnya, termasuk tautan ke halaman yang sedang dibuka.
 */
export function TutupMenuSaatPindah({ idMenu }: { idMenu: string }) {
  const path = usePathname()
  useEffect(() => {
    document.getElementById(idMenu)?.removeAttribute('open')
  }, [path, idMenu])
  useEffect(() => {
    const menu = document.getElementById(idMenu)
    if (!menu) return
    const saatKlik = (e: Event) => {
      if ((e.target as Element | null)?.closest('a')) menu.removeAttribute('open')
    }
    menu.addEventListener('click', saatKlik)
    return () => menu.removeEventListener('click', saatKlik)
  }, [idMenu])
  return null
}
