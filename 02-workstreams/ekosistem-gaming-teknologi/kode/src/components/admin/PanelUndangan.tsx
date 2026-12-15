'use client'

import { Button, useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useId, useState } from 'react'

import type { Peran } from '@/access/peran'
import { bolehMengundang } from '@/domain/pengguna/audit-pengguna'

interface Hasil {
  tautan: string
  berlakuSampai: string
  terkirim: boolean
}

const formatWaktu = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )

/**
 * Tautan undangan / set kata sandi untuk akun lain (EDT-06). Admin menyalin tautan dan
 * mengirimnya sendiri bila email belum terpasang.
 */
export function PanelUndangan() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const role = useFormFields(([f]) => f.role?.value) as Peran | undefined
  const [hasil, setHasil] = useState<Hasil | null>(null)
  const [galat, setGalat] = useState<string | null>(null)
  const [proses, setProses] = useState(false)
  const [tersalin, setTersalin] = useState(false)
  const idTautan = useId()

  if (!id || !user || !bolehMengundang(user as never, { id, role })) return null

  async function buat() {
    setProses(true)
    setGalat(null)
    setTersalin(false)
    try {
      const res = await fetch(`/api/users/${id}/undangan`, {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json().catch(() => null)
      if (res.ok) setHasil(data as Hasil)
      else setGalat((data as { error?: string } | null)?.error ?? 'Tautan gagal dibuat. Coba lagi.')
    } catch {
      setGalat('Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.')
    }
    setProses(false)
  }

  async function salin() {
    if (!hasil) return
    try {
      await navigator.clipboard.writeText(hasil.tautan)
      setTersalin(true)
    } catch {
      setGalat('Tidak bisa menyalin otomatis. Pilih teks tautan lalu salin manual.')
    }
  }

  return (
    <section className="panel-transisi" aria-labelledby={`${idTautan}-judul`}>
      <h3 id={`${idTautan}-judul`} className="panel-transisi__judul">
        Undangan &amp; kata sandi
      </h3>
      <p className="panel-transisi__info">
        Buat tautan agar pengguna ini mengatur kata sandinya sendiri. Tautan lama otomatis tidak
        berlaku.
      </p>
      <div className="panel-transisi__tombol">
        <Button
          type="button"
          buttonStyle="secondary"
          size="small"
          disabled={proses}
          onClick={() => void buat()}
        >
          {proses ? 'Membuat…' : hasil ? 'Buat tautan baru' : 'Buat tautan undangan'}
        </Button>
      </div>
      {hasil && (
        <div className="panel-transisi__form">
          <label htmlFor={idTautan}>
            Tautan (berlaku sampai {formatWaktu(hasil.berlakuSampai)})
          </label>
          <input
            id={idTautan}
            type="text"
            readOnly
            value={hasil.tautan}
            onFocus={(e) => e.target.select()}
          />
          <div className="panel-transisi__tombol">
            <Button type="button" buttonStyle="primary" size="small" onClick={() => void salin()}>
              {tersalin ? 'Tersalin' : 'Salin tautan'}
            </Button>
          </div>
          <p className="panel-transisi__info" role="status">
            {hasil.terkirim
              ? 'Tautan juga sudah dikirim ke email pengguna.'
              : 'Email belum terpasang: kirim tautan ini sendiri ke pengguna lewat kanal yang aman.'}
          </p>
        </div>
      )}
      {galat && (
        <p role="alert" className="panel-transisi__galat">
          {galat}
        </p>
      )}
    </section>
  )
}
