'use client'

import { useState, useTransition } from 'react'
import { kirimLaporan } from '@/app/(situs)/laporkan/actions'
import { Turnstile } from '@/components/situs/Turnstile'

type Props = { jenisTarget: 'artikel' | 'produk'; idTarget: number | string; siteKey: string }

export function TombolLaporkan({ jenisTarget, idTarget, siteKey }: Props) {
  const [terbuka, setTerbuka] = useState(false)
  const [hasil, setHasil] = useState<{ ok: boolean; pesan: string } | null>(null)
  // Token Turnstile sekali pakai: remount widget setiap kali kirim.
  const [percobaan, setPercobaan] = useState(0)
  const [sedangKirim, mulai] = useTransition()

  if (hasil?.ok) return <p role="status">{hasil.pesan}</p>
  if (!terbuka) {
    return (
      <button type="button" onClick={() => setTerbuka(true)} className="text-sm text-slate-600 underline">
        Laporkan
      </button>
    )
  }

  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        mulai(async () => {
          setHasil(await kirimLaporan(fd))
          setPercobaan((n) => n + 1)
        })
      }}
      className="max-w-md space-y-3"
    >
      <input type="hidden" name="jenisTarget" defaultValue={jenisTarget} />
      <input type="hidden" name="idTarget" defaultValue={String(idTarget)} />
      <label className="block">
        Alasan
        <textarea
          name="alasan"
          required
          rows={3}
          maxLength={1000}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      <Turnstile key={percobaan} siteKey={siteKey} />
      {hasil && !hasil.ok && (
        <p role="alert" className="text-red-700">
          {hasil.pesan}
        </p>
      )}
      <button
        type="submit"
        disabled={sedangKirim}
        className="rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-700 disabled:opacity-50"
      >
        Kirim laporan
      </button>
    </form>
  )
}
