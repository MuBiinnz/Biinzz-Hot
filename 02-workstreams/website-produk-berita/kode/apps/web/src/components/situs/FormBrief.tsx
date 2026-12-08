'use client'

import { useActionState, useState, useTransition } from 'react'
import { kirimBrief } from '@/app/(situs)/jasa-web/brief/actions'
import { LABEL_ANGGARAN, LABEL_JENIS_WEBSITE } from '@/lib/labelBrief'
import { Turnstile } from './Turnstile'

type Props = { paket: { id: string; nama: string }[]; paketAwal?: string; siteKey: string }

const input = 'mt-1 w-full rounded border border-kontrol bg-permukaan text-teks px-3 py-2'

export function FormBrief({ paket, paketAwal, siteKey }: Props) {
  const [hasil, aksi] = useActionState(
    async (_: { ok: false; pesan: string } | null, fd: FormData) => kirimBrief(fd),
    null,
  )
  // Token Turnstile sekali pakai: remount widget setiap kali kirim gagal.
  const [percobaan, setPercobaan] = useState(0)
  // onSubmit + transition (bukan <form action>) agar React 19 tidak mengosongkan field saat gagal.
  const [sedangKirim, mulai] = useTransition()

  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        mulai(async () => {
          await aksi(fd)
          setPercobaan((n) => n + 1)
        })
      }}
      className="mt-6 space-y-4"
    >
      <label className="block">
        Nama
        <input name="nama" required maxLength={100} className={input} />
      </label>
      <label className="block">
        Nomor WhatsApp
        <input name="kontakWa" type="tel" required className={input} />
      </label>
      <label className="block">
        Nama usaha
        <input name="namaUsaha" maxLength={100} className={input} />
      </label>
      <label className="block">
        Paket
        <select name="paket" defaultValue={paketAwal ?? ''} className={input}>
          <option value="">Belum memilih</option>
          {paket.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Jenis website
        <select name="jenisWebsite" required defaultValue="" className={input}>
          <option value="" disabled>
            Pilih jenis website
          </option>
          {Object.entries(LABEL_JENIS_WEBSITE).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Anggaran
        <select name="anggaranKisaran" defaultValue="belum-tahu" className={input}>
          {Object.entries(LABEL_ANGGARAN).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Keinginan desain
        <textarea name="keinginanDesain" rows={4} maxLength={2000} className={input} />
      </label>
      <Turnstile key={percobaan} siteKey={siteKey} />
      {hasil && !hasil.ok && (
        <p role="alert" className="text-bahaya">
          {hasil.pesan}
        </p>
      )}
      <button
        type="submit"
        disabled={sedangKirim}
        className="min-h-11 rounded bg-teks px-4 py-2 text-latar hover:bg-teks-2 disabled:opacity-50"
      >
        Kirim brief
      </button>
    </form>
  )
}
