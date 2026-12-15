import type { PengaturanSitus } from '@/lib/pengaturan-situs'

import { Wordmark } from './Wordmark'

const NAMA_PLATFORM: Record<string, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  discord: 'Discord',
}

/** Footer hanya memuat informasi nyata dari pengaturan situs; bagian yang kosong tidak ditampilkan. */
export function FooterSitus({ pengaturan }: { pengaturan: PengaturanSitus }) {
  const { siteName, tagline, kontak, sosial } = pengaturan
  const tahun = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t border-garis bg-permukaan">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Wordmark nama={siteName} />
          {tagline && <p className="mt-2 text-teks-redup">{tagline}</p>}
        </div>
        {(kontak?.email || (sosial && sosial.length > 0)) && (
          <ul className="flex flex-col gap-1">
            {kontak?.email && (
              <li>
                <a
                  href={`mailto:${kontak.email}`}
                  className="inline-flex min-h-11 items-center text-aksen-teks underline underline-offset-4"
                >
                  {kontak.email}
                </a>
              </li>
            )}
            {sosial?.map((s) => (
              <li key={s.id ?? s.url}>
                <a
                  href={s.url}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="inline-flex min-h-11 items-center text-aksen-teks underline underline-offset-4"
                >
                  {NAMA_PLATFORM[s.platform] ?? s.platform}
                  <span className="sr-only"> (tab baru)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="border-t border-garis px-4 py-4 text-center text-sm text-teks-redup">
        © {tahun} {siteName}
      </p>
    </footer>
  )
}
