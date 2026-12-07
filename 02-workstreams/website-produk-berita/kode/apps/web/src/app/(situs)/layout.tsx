import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Biinzz',
  description: 'Produk, berita, dan jasa pembuatan website.',
}

const NAV = [
  { href: '/produk', label: 'Produk' },
  { href: '/berita', label: 'Berita' },
  { href: '/jasa-web', label: 'Jasa Web' },
  { href: '/tentang', label: 'Tentang' },
  { href: '/kontak', label: 'Kontak' },
]

export default function SitusLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col bg-white text-slate-900">
        <header className="border-b border-slate-200">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
            <Link href="/" className="mr-auto text-lg font-bold">
              Biinzz
            </Link>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-sm hover:underline">
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-slate-200">
          <div className="mx-auto flex max-w-5xl gap-6 px-4 py-6 text-sm text-slate-600">
            <Link href="/faq" className="hover:underline">
              FAQ
            </Link>
            <Link href="/daftar" className="hover:underline">
              Daftar Kontributor
            </Link>
          </div>
        </footer>
      </body>
    </html>
  )
}
