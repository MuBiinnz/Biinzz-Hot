'use client'

import { useEffect, useState } from 'react'

import { LABEL_STATUS, type StatusArtikel } from '@/domain/editorial/artikel'

interface Entri {
  id: number
  fromStatus: StatusArtikel
  toStatus: StatusArtikel
  notes?: string | null
  actor?: number | { id: number; name?: string | null } | null
  createdAt: string
}

const BATAS = 5

const tanggal = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )

const namaAktor = (a: Entri['actor']) => {
  if (a == null) return 'Sistem'
  return typeof a === 'object' && a.name ? a.name : 'Tim redaksi'
}

/**
 * Riwayat status terakhir artikel + catatan editor (EDT-08). Data dari `editorial-reviews`;
 * contributor hanya bisa membaca riwayat artikel miliknya (access koleksi).
 */
export function RiwayatStatus({ idArtikel }: { idArtikel: number | string }) {
  const [entri, setEntri] = useState<Entri[] | null>(null)
  const [galat, setGalat] = useState(false)

  useEffect(() => {
    let batal = false
    const url = `/api/editorial-reviews?where[article][equals]=${idArtikel}&sort=-createdAt&limit=${BATAS}&depth=1`
    fetch(url, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { docs: Entri[] }) => !batal && setEntri(data.docs))
      .catch(() => !batal && setGalat(true))
    return () => {
      batal = true
    }
  }, [idArtikel])

  if (galat) return <p className="panel-transisi__info">Riwayat status gagal dimuat.</p>
  if (!entri) return <p className="panel-transisi__info">Memuat riwayat…</p>
  if (entri.length === 0) return null

  return (
    <div className="panel-transisi__riwayat">
      <h4>Riwayat status</h4>
      <ol>
        {entri.map((e) => (
          <li key={e.id}>
            <span>
              {LABEL_STATUS[e.fromStatus]} → <strong>{LABEL_STATUS[e.toStatus]}</strong>
            </span>
            <span className="panel-transisi__meta">
              {namaAktor(e.actor)} · {tanggal(e.createdAt)}
            </span>
            {e.notes && <blockquote>{e.notes}</blockquote>}
          </li>
        ))}
      </ol>
    </div>
  )
}
