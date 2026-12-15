import type { Metadata } from 'next'
import { Chakra_Petch, Plus_Jakarta_Sans } from 'next/font/google'
import React from 'react'

import { FooterSitus } from '@/components/layout/FooterSitus'
import { HeaderSitus } from '@/components/layout/HeaderSitus'
import { SkripTema } from '@/components/layout/SkripTema'
import { navigasiSitus } from '@/components/layout/navigasi'
import { gambarMedia } from '@/lib/berita/gambar'
import { getEnv } from '@/lib/env'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'
import { SLUG_HALAMAN, SLUG_LEGAL } from '@/lib/perusahaan/halaman'
import { halamanTerbit } from '@/lib/perusahaan/query'

import './globals.css'

// Display: sudut tegas selaras motif HUD. Teks: karya desainer Indonesia, terbaca di layar kecil.
const chakra = Chakra_Petch({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-chakra',
  display: 'swap',
})
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

// Render per request agar build tidak bergantung pada DB. Query DB-nya dicache
// (`src/lib/cache.ts`, tag `konten`) dan dihapus oleh hook CMS saat konten berubah.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { siteName, tagline, defaultSeo } = await ambilPengaturanSitus()
  const deskripsi =
    defaultSeo?.description ||
    tagline ||
    'Berita gaming & teknologi, serta jasa pembuatan website dan aplikasi.'
  const gambar = gambarMedia(defaultSeo?.ogImage, 'w1200')
  return {
    metadataBase: new URL(getEnv().NEXT_PUBLIC_SITE_URL),
    title: { default: defaultSeo?.title || siteName, template: `%s | ${siteName}` },
    description: deskripsi,
    openGraph: {
      siteName,
      locale: 'id_ID',
      type: 'website',
      images: gambar ? [gambar] : undefined,
    },
  }
}

export default async function SitusLayout({ children }: { children: React.ReactNode }) {
  const [pengaturan, terbit] = await Promise.all([ambilPengaturanSitus(), halamanTerbit()])
  const tautanLegal = SLUG_LEGAL.filter((s) => terbit.has(s)).map((s) => ({
    href: `/${s}`,
    label: SLUG_HALAMAN[s],
  }))

  return (
    <html lang="id" className={`${chakra.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <SkripTema />
      </head>
      <body className="flex flex-col">
        <a
          href="#konten"
          className="sr-only z-50 bg-permukaan px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
        >
          Langsung ke konten
        </a>
        <HeaderSitus
          namaSitus={pengaturan.siteName}
          navigasi={navigasiSitus(terbit.has('tentang'))}
        />
        <main id="konten" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <FooterSitus pengaturan={pengaturan} tautanLegal={tautanLegal} />
      </body>
    </html>
  )
}
