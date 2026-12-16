'use client'

import { Button, useAuth, useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui'
import { useId, useState } from 'react'

import {
  ALASAN_MAKS,
  daftarTransisiKampanye,
  statusEfektif,
  type AktorKampanye,
} from '@/domain/iklan/kampanye'
import {
  LABEL_STATUS_KAMPANYE,
  totalLunas,
  type Pembayaran,
  type StatusKampanye,
} from '@/domain/iklan/konstanta'

import { labelAksiKampanye, perluAlasan } from './aksi-kampanye'

const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`

/**
 * Tombol transisi status kampanye di sidebar admin (ADS-02). Server memvalidasi ulang semuanya;
 * panel hanya menampilkan transisi yang mungkin untuk status sekarang.
 */
export function PanelKampanye() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const status = useFormFields(([f]) => f.status?.value) as StatusKampanye | undefined
  const startAt = useFormFields(([f]) => f.startAt?.value) as string | undefined
  const endAt = useFormFields(([f]) => f.endAt?.value) as string | undefined
  const harga = Number(useFormFields(([f]) => f.agreedPrice?.value) ?? 0)
  const berubah = useFormModified()

  const [dipilih, setDipilih] = useState<StatusKampanye | null>(null)
  const [alasan, setAlasan] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [proses, setProses] = useState(false)
  const [lunas, setLunas] = useState<number | null>(null)
  const idAlasan = useId()
  const idGalat = useId()

  if (!id || !status || !user) return null
  const sekarang = new Date()
  const tujuan = daftarTransisiKampanye(
    { status, startAt, endAt },
    user as unknown as AktorKampanye,
    sekarang,
  )
  const efektif = statusEfektif({ status, startAt, endAt }, sekarang)
  const kurangBayar = dipilih === 'scheduled' && lunas !== null && lunas < harga
  const butuhAlasan = !!dipilih && (perluAlasan(dipilih) || kurangBayar)

  async function cekPembayaran() {
    // Jumlah lunas dibaca dari data tersimpan, bukan isian form yang belum disimpan.
    const res = await fetch(`/api/campaigns/${id}?depth=0`, { credentials: 'include' })
    const doc = (await res.json().catch(() => null)) as { payments?: Pembayaran[] } | null
    const total = totalLunas(doc?.payments)
    setLunas(total)
    return total
  }

  async function jalankan(ke: StatusKampanye) {
    setProses(true)
    setGalat(null)
    try {
      const res = await fetch(`/api/campaigns/${id}/transition`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: ke,
          reason: alasan.trim() || undefined,
          override: ke === 'scheduled' && kurangBayar ? true : undefined,
        }),
      })
      if (res.ok) {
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

  async function pilih(ke: StatusKampanye) {
    setGalat(null)
    if (ke === 'scheduled') {
      const total = await cekPembayaran().catch(() => null)
      if (total === null) {
        setGalat('Tidak bisa membaca data pembayaran. Coba lagi.')
        return
      }
      if (total < harga) {
        setDipilih(ke)
        return
      }
      return void jalankan(ke)
    }
    if (perluAlasan(ke)) setDipilih(ke)
    else void jalankan(ke)
  }

  return (
    <section className="panel-transisi" aria-labelledby={`${idGalat}-judul`}>
      <h3 id={`${idGalat}-judul`} className="panel-transisi__judul">
        Status: {LABEL_STATUS_KAMPANYE[status]}
      </h3>
      {efektif !== status && (
        <p className="panel-transisi__info">
          Menurut jadwal: {LABEL_STATUS_KAMPANYE[efektif]}. Status tersimpan dirapikan otomatis
          paling lambat 5 menit.
        </p>
      )}

      {tujuan.length === 0 ? (
        <p className="panel-transisi__info">Tidak ada tindakan status untuk kampanye ini.</p>
      ) : berubah ? (
        <p className="panel-transisi__info">Simpan perubahan dulu sebelum mengubah status.</p>
      ) : dipilih ? (
        <div
          className="panel-transisi__form"
          role="group"
          aria-label={labelAksiKampanye(status, dipilih)}
        >
          {kurangBayar && (
            <p className="panel-transisi__info">
              Pembayaran lunas {rupiah(lunas ?? 0)} dari {rupiah(harga)}. Jadwalkan tetap bisa
              dengan alasan (override), dan tercatat di log audit.
            </p>
          )}
          {butuhAlasan && (
            <>
              <label htmlFor={idAlasan}>
                {kurangBayar ? 'Alasan override (wajib)' : 'Alasan (wajib)'}
              </label>
              <textarea
                id={idAlasan}
                value={alasan}
                maxLength={ALASAN_MAKS}
                rows={3}
                onChange={(e) => setAlasan(e.target.value)}
                aria-describedby={galat ? idGalat : undefined}
              />
            </>
          )}
          <div className="panel-transisi__tombol">
            <Button
              type="button"
              buttonStyle="primary"
              size="small"
              disabled={proses}
              onClick={() => void jalankan(dipilih)}
            >
              {proses ? 'Memproses…' : labelAksiKampanye(status, dipilih)}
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
              buttonStyle={ke === 'rejected' || ke === 'cancelled' ? 'secondary' : 'primary'}
              size="small"
              disabled={proses}
              onClick={() => void pilih(ke)}
            >
              {labelAksiKampanye(status, ke)}
            </Button>
          ))}
        </div>
      )}

      {galat && (
        <p id={idGalat} role="alert" className="panel-transisi__galat">
          {galat}
        </p>
      )}
    </section>
  )
}
