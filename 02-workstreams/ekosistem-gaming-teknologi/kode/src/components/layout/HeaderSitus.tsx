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
          <nav aria-label="Navigasi utama" className="hidden md:block">
            <ul className="flex items-center gap-5">
              {navigasi.map((t) => (
                <li key={t.href}>
                  <TautanAktif item={t} />
                </li>
              ))}
            </ul>
          </nav>
          <ToggleTema />
          <MenuMobile tautan={navigasi} />
        </div>
      </div>
    </header>
  )
}
