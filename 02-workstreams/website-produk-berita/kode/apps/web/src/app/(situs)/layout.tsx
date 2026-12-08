import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { NavSitus } from '@/components/situs/NavSitus'
import './globals.css'

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', display: 'swap' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: 'Biinzz',
  description: 'Produk, berita, dan jasa pembuatan website.',
}

const kelasFooter =
  'inline-flex min-h-11 items-center hover:text-teks hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks'

export default function SitusLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${spaceGrotesk.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col bg-latar font-isi text-teks">
        <header className="border-b border-garis">
          <NavSitus />
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-garis">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4 py-4 text-sm text-teks-2">
            <span className="mr-auto font-judul font-bold text-teks">Biinzz</span>
            <Link href="/faq" className={kelasFooter}>
              FAQ
            </Link>
            <Link href="/daftar" className={kelasFooter}>
              Daftar Kontributor
            </Link>
          </div>
        </footer>
      </body>
    </html>
  )
}
