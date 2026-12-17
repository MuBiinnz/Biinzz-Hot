'use client'

import Link from 'next/link'
import Script from 'next/script'
import { useActionState, useEffect, useRef } from 'react'

import { AreaTeks, Centang, Pilihan } from '@/components/ui/Bidang'
import { Masukan } from '@/components/ui/Masukan'
import { Tombol } from '@/components/ui/Tombol'
import { ANGGARAN, FIELD_HONEYPOT } from '@/domain/lead/konstanta'
import type { HasilForm } from '@/lib/lead/proses'

interface Props {
  aksi: (sebelum: HasilForm, formData: FormData) => Promise<HasilForm>
  /** Pilihan layanan (kosong = field tidak ditampilkan, mis. form pasang iklan). */
  layanan?: { value: string; label: string }[]
  layananAwal?: string
  labelPesan: string
  petunjukPesan: string
  labelKirim: string
  /** Site key Turnstile; tanpa nilai, widget tidak dirender. */
  turnstileSiteKey?: string
  /** Tautan kebijakan privasi bila halamannya sudah terbit. */
  privasiTerbit: boolean
}

const AWAL: HasilForm = { status: 'awal' }

export function FormLead({
  aksi,
  layanan = [],
  layananAwal,
  labelPesan,
  petunjukPesan,
  labelKirim,
  turnstileSiteKey,
  privasiTerbit,
}: Props) {
  const [hasil, kirim, mengirim] = useActionState(aksi, AWAL)
  const refStatus = useRef<HTMLDivElement>(null)

  // Setelah kirim, fokus pindah ke pesan hasil agar pembaca layar langsung mendengarnya.
  useEffect(() => {
    if (hasil.status !== 'awal') refStatus.current?.focus()
  }, [hasil])

  if (hasil.status === 'berhasil') {
    return (
      <div
        ref={refStatus}
        tabIndex={-1}
        role="status"
        className="rounded-sm border-2 border-sukses bg-permukaan p-6"
      >
        <p className="text-xl font-bold">Terima kasih, pesanmu sudah kami terima.</p>
        <p className="mt-2 text-teks-redup">Tim kami akan membalas lewat email yang kamu isi.</p>
      </div>
    )
  }

  const galat = hasil.status === 'galat' ? hasil.galat : undefined
  const nilai = hasil.status === 'galat' ? (hasil.nilai ?? {}) : {}

  return (
    <form action={kirim} noValidate className="flex flex-col gap-5">
      {hasil.status === 'galat' && (
        <div
          ref={refStatus}
          tabIndex={-1}
          role="alert"
          className="rounded-sm border-2 border-bahaya bg-permukaan p-4 font-semibold"
        >
          {hasil.pesan}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Masukan
          label="Nama"
          name="nama"
          autoComplete="name"
          required
          defaultValue={nilai.nama}
          galat={galat?.nama}
        />
        <Masukan
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={nilai.email}
          galat={galat?.email}
        />
        <Masukan
          label="Telepon / WhatsApp"
          name="telepon"
          type="tel"
          autoComplete="tel"
          defaultValue={nilai.telepon}
          galat={galat?.telepon}
        />
        <Masukan
          label="Perusahaan"
          name="perusahaan"
          autoComplete="organization"
          defaultValue={nilai.perusahaan}
          galat={galat?.perusahaan}
        />
        {layanan.length > 0 && (
          <Pilihan
            label="Layanan yang diminati"
            name="layanan"
            pilihan={layanan}
            defaultValue={nilai.layanan ?? layananAwal ?? ''}
          />
        )}
        <Pilihan
          label="Perkiraan anggaran"
          name="anggaran"
          pilihan={Object.entries(ANGGARAN).map(([value, label]) => ({ value, label }))}
          defaultValue={nilai.anggaran ?? ''}
        />
      </div>

      <AreaTeks
        label={labelPesan}
        name="pesan"
        petunjuk={petunjukPesan}
        wajib
        maxLength={2000}
        defaultValue={nilai.pesan}
        galat={galat?.pesan}
      />

      {/* Honeypot: tersembunyi dari manusia dan pembaca layar; bot yang mengisinya ditolak diam-diam. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="situs-web">Jangan diisi</label>
        <input id="situs-web" name={FIELD_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <Centang
        name="setuju"
        wajib
        galat={galat?.setuju}
        label="Saya setuju data ini dipakai untuk menghubungi saya terkait permintaan ini."
      >
        {privasiTerbit && (
          <>
            {' '}
            Baca{' '}
            <Link
              href="/kebijakan-privasi"
              className="text-aksen-teks underline underline-offset-4"
            >
              kebijakan privasi
            </Link>
            .
          </>
        )}
      </Centang>

      {turnstileSiteKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-language="id" />
        </>
      )}

      <div>
        <Tombol type="submit" disabled={mengirim}>
          {mengirim ? 'Mengirim…' : labelKirim}
        </Tombol>
      </div>
    </form>
  )
}
