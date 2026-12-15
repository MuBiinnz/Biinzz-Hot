'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { ariaCurrent, type ItemNavigasi } from './navigasi'

interface Props {
  tautan: ItemNavigasi[]
}

/** Menu navigasi layar kecil: tombol dengan aria-expanded, tutup dengan Escape, fokus kembali ke tombol. */
export function MenuMobile({ tautan }: Props) {
  const [buka, setBuka] = useState(false)
  const idPanel = useId()
  const tombol = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()

  // Tutup saat berpindah halaman.
  const [pathTerakhir, setPathTerakhir] = useState(pathname)
  if (pathTerakhir !== pathname) {
    setPathTerakhir(pathname)
    setBuka(false)
  }

  useEffect(() => {
    if (!buka) return
    const tekan = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBuka(false)
        tombol.current?.focus()
      }
    }
    document.addEventListener('keydown', tekan)
    return () => document.removeEventListener('keydown', tekan)
  }, [buka])

  return (
    <div className="lg:hidden">
      <button
        ref={tombol}
        type="button"
        aria-expanded={buka}
        aria-controls={idPanel}
        onClick={() => setBuka((b) => !b)}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-garis-kontrol px-3 font-display font-semibold transition-colors hover:border-teks hover:bg-latar"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        >
          {buka ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        Menu
      </button>
      <nav
        id={idPanel}
        aria-label="Navigasi utama"
        hidden={!buka}
        className="absolute inset-x-0 top-full border-b border-garis bg-permukaan px-4 py-3 shadow-lg"
      >
        <ul className="flex flex-col">
          {tautan.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={ariaCurrent(pathname, t)}
                className="flex min-h-11 items-center font-semibold aria-[current=page]:text-aksen-teks aria-[current=true]:text-aksen-teks"
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
