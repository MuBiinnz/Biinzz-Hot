import type { Metadata } from 'next'

import { FormLead } from '@/components/lead/FormLead'
import { InfoKontak } from '@/components/lead/InfoKontak'
import { getEnv } from '@/lib/env'
import { kirimKontak } from '@/lib/lead/aksi'
import { ambilPengaturanSitus } from '@/lib/pengaturan-situs'
import { daftarLayanan, halamanTerbit } from '@/lib/perusahaan/query'
import { metadataSeo } from '@/lib/seo-situs'

export const generateMetadata = (): Promise<Metadata> =>
  metadataSeo({
    judul: 'Kontak',
    deskripsi: 'Ceritakan proyek website atau aplikasi yang ingin kamu bangun.',
    path: '/kontak',
  })

export default async function KontakPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ kontak }, layanan, terbit, { layanan: slugAwal }] = await Promise.all([
    ambilPengaturanSitus(),
    daftarLayanan(),
    halamanTerbit(),
    searchParams,
  ])
  const layananAwal = layanan.find((l) => l.slug === slugAwal)?.id

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h1 className="text-4xl font-bold sm:text-5xl">Kontak</h1>
        <p className="mt-4 max-w-2xl text-lg text-teks-redup">
          Ceritakan proyek yang ingin kamu bangun. Kami balas lewat email.
        </p>
        <div className="mt-8">
          <FormLead
            aksi={kirimKontak}
            layanan={layanan.map((l) => ({ value: String(l.id), label: l.title }))}
            layananAwal={layananAwal ? String(layananAwal) : undefined}
            labelPesan="Ceritakan kebutuhanmu"
            petunjukPesan="Mis. jenis website/aplikasi, fitur utama, dan target waktu. Minimal 20 karakter."
            labelKirim="Kirim pesan"
            turnstileSiteKey={getEnv().TURNSTILE_SITE_KEY}
            privasiTerbit={terbit.has('kebijakan-privasi')}
          />
        </div>
      </div>
      <div className="lg:pt-24">
        <InfoKontak kontak={kontak} />
      </div>
    </div>
  )
}
