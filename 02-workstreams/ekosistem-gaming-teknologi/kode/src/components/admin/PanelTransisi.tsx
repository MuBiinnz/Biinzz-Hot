'use client'

import { Button, useAuth, useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui'
import { useId, useState } from 'react'

import { LABEL_STATUS, type StatusArtikel } from '@/domain/editorial/artikel'
import { CATATAN_MAKS, daftarTransisi, type AktorTransisi } from '@/domain/editorial/transisi'

import { labelAksi, perluIsian, type Isian } from './aksi-transisi'
import { RiwayatStatus } from './RiwayatStatus'

/**
 * Tombol transisi status artikel di sidebar admin (EDT-04). Hanya transisi yang sah untuk peran
 * dan status sekarang yang ditampilkan; server tetap memvalidasi ulang semuanya.
 */
export function PanelTransisi() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const status = useFormFields(([f]) => f.status?.value) as StatusArtikel | undefined
  const author = useFormFields(([f]) => f.author?.value) as number | string | undefined
  const berubah = useFormModified()

  const [dipilih, setDipilih] = useState<StatusArtikel | null>(null)
  const [catatan, setCatatan] = useState('')
  const [jadwal, setJadwal] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [proses, setProses] = useState(false)
  const idCatatan = useId()
  const idJadwal = useId()
  const idGalat = useId()

  if (!id || !status || !user) return null
  const tujuan = daftarTransisi({ id, status, author }, user as unknown as AktorTransisi)
  const isian: Isian = dipilih ? perluIsian(status, dipilih) : null

  async function jalankan(ke: StatusArtikel) {
    setProses(true)
    setGalat(null)
    try {
      const res = await fetch(`/api/articles/${id}/transition`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: ke,
          notes: isian === 'catatan' ? catatan : undefined,
          publishAt: isian === 'jadwal' && jadwal ? new Date(jadwal).toISOString() : undefined,
        }),
      })
      if (res.ok) {
        // Muat ulang agar seluruh form (status, jadwal, riwayat versi) memakai data terbaru.
        window.location.reload()
        return
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      setGalat(data?.error ?? 'Status gagal diubah. Coba lagi.')
    } catch {
      setGalat('Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.')
    }
    setProses(false)
  }

  function pilih(ke: StatusArtikel) {
    setGalat(null)
    if (perluIsian(status as StatusArtikel, ke)) setDipilih(ke)
    else void jalankan(ke)
  }

  return (
    <section className="panel-transisi" aria-labelledby={`${idGalat}-judul`}>
      <h3 id={`${idGalat}-judul`} className="panel-transisi__judul">
        Status: {LABEL_STATUS[status]}
      </h3>

      {tujuan.length === 0 ? (
        <p className="panel-transisi__info">Tidak ada tindakan status yang bisa Anda lakukan.</p>
      ) : berubah ? (
        <p className="panel-transisi__info">Simpan perubahan dulu sebelum mengubah status.</p>
      ) : dipilih ? (
        // Bukan <form>: panel ini berada di dalam form dokumen Payload, dan form bersarang tidak sah.
        <div className="panel-transisi__form" role="group" aria-label={labelAksi(status, dipilih)}>
          {isian === 'catatan' && (
            <>
              <label htmlFor={idCatatan}>Catatan untuk penulis (wajib)</label>
              <textarea
                id={idCatatan}
                value={catatan}
                maxLength={CATATAN_MAKS}
                rows={4}
                onChange={(e) => setCatatan(e.target.value)}
                aria-describedby={galat ? idGalat : undefined}
              />
            </>
          )}
          {isian === 'jadwal' && (
            <>
              <label htmlFor={idJadwal}>Waktu terbit (zona waktu perangkat Anda)</label>
              <input
                id={idJadwal}
                type="datetime-local"
                value={jadwal}
                onChange={(e) => setJadwal(e.target.value)}
                onKeyDown={(e) => {
                  // Enter tidak boleh men-submit form dokumen di luar panel.
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void jalankan(dipilih)
                  }
                }}
                aria-describedby={galat ? idGalat : undefined}
              />
            </>
          )}
          {isian === 'konfirmasi' && (
            <p className="panel-transisi__info">
              Artikel akan hilang dari situs publik. Hanya admin yang bisa menerbitkannya lagi.
            </p>
          )}
          <div className="panel-transisi__tombol">
            <Button
              type="button"
              buttonStyle="primary"
              size="small"
              disabled={proses}
              onClick={() => void jalankan(dipilih)}
            >
              {proses ? 'Memproses…' : labelAksi(status, dipilih)}
            </Button>
            <Button
              type="button"
              buttonStyle="secondary"
              size="small"
              disabled={proses}
              onClick={() => {
                setDipilih(null)
                setGalat(null)
              }}
            >
              Batal
            </Button>
          </div>
        </div>
      ) : (
        <div className="panel-transisi__tombol">
          {tujuan.map((ke) => (
            <Button
              key={ke}
              type="button"
              buttonStyle={ke === 'rejected' || ke === 'archived' ? 'secondary' : 'primary'}
              size="small"
              disabled={proses}
              onClick={() => pilih(ke)}
            >
              {labelAksi(status, ke)}
            </Button>
          ))}
        </div>
      )}

      {galat && (
        <p id={idGalat} role="alert" className="panel-transisi__galat">
          {galat}
        </p>
      )}

      <RiwayatStatus idArtikel={id} />
    </section>
  )
}
