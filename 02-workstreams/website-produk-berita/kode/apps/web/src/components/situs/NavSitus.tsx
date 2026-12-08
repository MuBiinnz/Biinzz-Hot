import Link from 'next/link'
import { TutupMenuSaatPindah } from './TutupMenuSaatPindah'

const NAV = [
  { href: '/produk', label: 'Produk' },
  { href: '/berita', label: 'Berita' },
  { href: '/jasa-web', label: 'Jasa Web' },
  { href: '/tentang', label: 'Tentang' },
  { href: '/kontak', label: 'Kontak' },
]

const kelasTautan =
  'inline-flex min-h-11 items-center rounded-xl px-3 text-sm text-teks-2 hover:text-teks focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks'

export function NavSitus() {
  return (
    <nav aria-label="Utama" className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2">
      <Link
        href="/"
        className="mr-auto inline-flex min-h-11 items-center font-judul text-lg font-bold text-teks focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks"
      >
        Biinzz
      </Link>
      <ul className="hidden items-center gap-1 md:flex">
        {NAV.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className={kelasTautan}>
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
      <details id="menu-mobile" className="relative md:hidden">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-xl border border-kontrol px-4 text-sm font-medium text-teks [&::-webkit-details-marker]:hidden">
          Menu
        </summary>
        <ul className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-garis bg-permukaan p-2 shadow-kartu">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className={`${kelasTautan} w-full`}>
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <TutupMenuSaatPindah idMenu="menu-mobile" />
    </nav>
  )
}
