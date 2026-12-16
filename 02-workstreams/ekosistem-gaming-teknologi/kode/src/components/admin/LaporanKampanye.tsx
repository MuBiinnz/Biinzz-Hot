'use client'

import { Button, useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useId, useState } from 'react'

import type { BarisLaporan, Laporan, Metrik } from '@/domain/iklan/laporan'
import { formatCtr } from '@/domain/iklan/metrik'

const angka = (n: number) => n.toLocaleString('id-ID')
const tanggal = (t: string) =>
  new Date(`${t}T00:00:00Z`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

type Status =
  { jenis: 'memuat' } | { jenis: 'galat'; pesan: string } | { jenis: 'siap'; laporan: Laporan }

function Tabel({
  judul,
  kolom,
  baris,
}: {
  judul: string
  kolom: string
  baris: (Metrik & { kunci: string; nama: string })[]
}) {
  return (
    <div className="laporan-kampanye__tabel">
      <table>
        <caption>{judul}</caption>
        <thead>
          <tr>
            <th scope="col">{kolom}</th>
            <th scope="col">Impresi</th>
            <th scope="col">Klik</th>
            <th scope="col">CTR</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.kunci}>
              <th scope="row">{b.nama}</th>
              <td>{angka(b.impresi)}</td>
              <td>{angka(b.klik)}</td>
              <td>{formatCtr(b.klik, b.impresi)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const keBaris = (daftar: BarisLaporan[]) =>
  daftar.map((b) => ({ ...b, kunci: String(b.id ?? 'tanpa-id') }))

async function ambilLaporan(
  id: number | string,
  rentang?: { dari: string; sampai: string },
): Promise<Status> {
  const qs = rentang ? `?${new URLSearchParams(rentang)}` : ''
  try {
    const res = await fetch(`/api/campaigns/${id}/report${qs}`, { credentials: 'include' })
    const data = (await res.json().catch(() => null)) as {
      laporan?: Laporan
      error?: string
    } | null
    if (!res.ok || !data?.laporan)
      return { jenis: 'galat', pesan: data?.error ?? 'Laporan gagal dimuat. Coba lagi.' }
    return { jenis: 'siap', laporan: data.laporan }
  } catch {
    return {
      jenis: 'galat',
      pesan: 'Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.',
    }
  }
}

/**
 * Laporan kampanye di halaman edit kampanye (ADS-05, TDD §6.4). Data dari
 * `GET /api/campaigns/:id/report`; rentang tanggal memakai WIB.
 */
export function LaporanKampanye() {
  const { id } = useDocumentInfo()
  const [status, setStatus] = useState<Status>({ jenis: 'memuat' })
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const idJudul = useId()

  const terapkan = useCallback((s: Status) => {
    if (s.jenis === 'siap') {
      setDari(s.laporan.dari)
      setSampai(s.laporan.sampai)
    }
    setStatus(s)
  }, [])

  useEffect(() => {
    if (!id) return
    let batal = false
    void ambilLaporan(id).then((s) => !batal && terapkan(s))
    return () => {
      batal = true
    }
  }, [id, terapkan])

  if (!id) return null
  const laporan = status.jenis === 'siap' ? status.laporan : null
  const adaData = !!laporan && (laporan.total.impresi > 0 || laporan.total.klik > 0)

  return (
    <section className="laporan-kampanye" aria-labelledby={idJudul}>
      <h3 id={idJudul} className="laporan-kampanye__judul">
        Laporan kampanye
      </h3>

      <form
        className="laporan-kampanye__rentang"
        onSubmit={(e) => {
          e.preventDefault()
          if (!id) return
          setStatus({ jenis: 'memuat' })
          void ambilLaporan(id, { dari, sampai }).then(terapkan)
        }}
      >
        <label>
          Dari
          <input type="date" value={dari} required onChange={(e) => setDari(e.target.value)} />
        </label>
        <label>
          Sampai
          <input type="date" value={sampai} required onChange={(e) => setSampai(e.target.value)} />
        </label>
        <Button type="submit" buttonStyle="secondary" size="small" disabled={!dari || !sampai}>
          Tampilkan
        </Button>
      </form>

      {status.jenis === 'memuat' && (
        <p className="laporan-kampanye__info" role="status">
          Memuat laporan…
        </p>
      )}
      {status.jenis === 'galat' && (
        <p className="laporan-kampanye__galat" role="alert">
          {status.pesan}
        </p>
      )}

      {laporan && (
        <>
          <dl className="laporan-kampanye__ringkas">
            <div>
              <dt>Impresi</dt>
              <dd>{angka(laporan.total.impresi)}</dd>
            </div>
            <div>
              <dt>Klik</dt>
              <dd>{angka(laporan.total.klik)}</dd>
            </div>
            <div>
              <dt>CTR</dt>
              <dd>{formatCtr(laporan.total.klik, laporan.total.impresi)}</dd>
            </div>
          </dl>

          {adaData ? (
            <>
              <Tabel judul="Per creative" kolom="Creative" baris={keBaris(laporan.perCreative)} />
              <Tabel judul="Per slot" kolom="Slot" baris={keBaris(laporan.perSlot)} />
              <Tabel
                judul="Per hari (WIB)"
                kolom="Tanggal"
                baris={laporan.perHari.map((h) => ({
                  ...h,
                  kunci: h.tanggal,
                  nama: tanggal(h.tanggal),
                }))}
              />
            </>
          ) : (
            <p className="laporan-kampanye__info">
              Belum ada impresi atau klik pada {tanggal(laporan.dari)} – {tanggal(laporan.sampai)}.
            </p>
          )}
        </>
      )}

      <div className="laporan-kampanye__catatan">
        <h4>Cara angka dihitung</h4>
        <ul>
          <li>
            Impresi tercatat saat minimal separuh iklan terlihat selama 1 detik. Satu pengunjung
            dihitung sekali per creative setiap 30 menit; aturan yang sama berlaku untuk klik.
          </li>
          <li>CTR = klik ÷ impresi. Tanpa impresi, CTR ditampilkan “—”.</li>
          <li>
            Bot, permintaan berlebihan, dan event di luar periode kampanye tidak dihitung. Tanggal
            memakai WIB.
          </li>
          <li>
            Angka bisa lebih rendah dari kenyataan: pengunjung dengan pemblokir iklan, atau yang
            menutup halaman sebelum data terkirim, tidak tercatat. Karena itu, sesekali klik bisa
            lebih banyak dari impresi.
          </li>
        </ul>
      </div>
    </section>
  )
}
