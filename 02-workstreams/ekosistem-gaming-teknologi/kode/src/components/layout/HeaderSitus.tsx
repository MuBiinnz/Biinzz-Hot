import Link from 'next/link'

import { MenuMobile } from './MenuMobile'
import type { ItemNavigasi } from './navigasi'
import { TautanAktif } from './TautanAktif'
import { ToggleTema } from './ToggleTema'
import { Wordmark } from './Wordmark'

export function HeaderSitus({
  namaSitus,
  navigasi,
}: {
  namaSitus: string
  navigasi: ItemNavigasi[]
}) {
  return (
    <header className="relative border-b border-garis bg-permukaan">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center"
          aria-label={`${namaSitus}, ke beranda`}
        >
          <Wordmark nama={namaSitus} />
        </Link>
        <div className="flex items-center gap-3">
          <nav aria-label="Navigasi utama" className="hidden lg:block">
            <ul className="flex items-center gap-5">
              {navigasi.map((t) => (
                <li key={t.href}>
                  <TautanAktif item={t} />
                </li>
              ))}
            </ul>
          </nav>
          <Link
            href="/cari"
            aria-label="Cari berita"
            title="Cari berita"
            className="inline-flex size-11 items-center justify-center rounded-sm border border-garis-kontrol text-teks transition-colors hover:border-teks hover:bg-latar"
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
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
          </Link>
          <ToggleTema />
          <MenuMobile tautan={navigasi} />
        </div>
      </div>
    </header>
  )
}
