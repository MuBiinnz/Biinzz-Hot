import type { PengaturanSitus } from '@/lib/pengaturan-situs'

/** Kontak langsung dari pengaturan situs; hanya data yang diisi yang ditampilkan. */
export function InfoKontak({ kontak }: { kontak: PengaturanSitus['kontak'] }) {
  const wa = kontak?.whatsapp?.replace(/[^\d]/g, '')
  if (!kontak?.email && !wa && !kontak?.telepon && !kontak?.alamat) return null
  return (
    <aside
      aria-labelledby="judul-kontak-langsung"
      className="rounded-sm border border-garis bg-permukaan p-6"
    >
      <h2 id="judul-kontak-langsung" className="text-lg font-bold">
        Kontak langsung
      </h2>
      <ul className="mt-3 flex flex-col gap-1">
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
        {wa && (
          <li>
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-aksen-teks underline underline-offset-4"
            >
              WhatsApp
              <span className="sr-only"> (tab baru)</span>
            </a>
          </li>
        )}
        {kontak?.telepon && (
          <li>
            <a
              href={`tel:${kontak.telepon.replace(/[^\d+]/g, '')}`}
              className="inline-flex min-h-11 items-center text-aksen-teks underline underline-offset-4"
            >
              {kontak.telepon}
            </a>
          </li>
        )}
        {kontak?.alamat && (
          <li className="mt-2 whitespace-pre-line text-teks-redup">{kontak.alamat}</li>
        )}
      </ul>
    </aside>
  )
}
