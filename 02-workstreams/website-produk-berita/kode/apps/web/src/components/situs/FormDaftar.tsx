'use client'

import { useState, useTransition } from 'react'
import { daftarKontributor } from '@/app/(situs)/daftar/actions'
import { Turnstile } from './Turnstile'

const input = 'mt-1 w-full rounded border border-kontrol bg-permukaan text-teks px-3 py-2'
const PESAN_SUKSES = 'Pendaftaran diterima. Akun Anda akan aktif setelah disetujui admin.'

export function FormDaftar({ siteKey }: { siteKey: string }) {
  const [hasil, setHasil] = useState<{ ok: boolean; pesan?: string } | null>(null)
  // Token Turnstile sekali pakai: remount widget setiap kali kirim.
  const [percobaan, setPercobaan] = useState(0)
  // onSubmit + transition (bukan <form action>) agar React 19 tidak mengosongkan field saat gagal.
  const [sedangKirim, mulai] = useTransition()

  if (hasil?.ok) {
    return (
      <p role="status" className="mt-6 rounded border border-gamer bg-permukaan p-4 text-teks">
        {PESAN_SUKSES}
      </p>
    )
  }

  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        mulai(async () => {
          setHasil(await daftarKontributor(fd))
          setPercobaan((n) => n + 1)
        })
      }}
      className="mt-6 space-y-4"
    >
      <label className="block">
        Nama
        <input name="nama" required maxLength={100} autoComplete="name" className={input} />
      </label>
      <label className="block">
        Email
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
      </label>
      <label className="block">
        Kata sandi
        <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={input} />
      </label>
      <label className="block">
        Peran
        <select name="peran" required defaultValue="penulis" className={input}>
          <option value="penulis">Penulis berita</option>
          <option value="developer">Developer game</option>
        </select>
      </label>
      <label className="block">
        Alasan mendaftar
        <textarea name="alasanDaftar" required rows={4} maxLength={1000} className={input} />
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
        Daftar
      </button>
    </form>
  )
}
