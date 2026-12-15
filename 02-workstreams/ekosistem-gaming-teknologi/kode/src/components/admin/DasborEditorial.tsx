import Link from 'next/link'
import type { ServerProps } from 'payload'

import { isAktif, isEditorPlus, type PenggunaAkses } from '@/access/peran'
import { LABEL_STATUS, STATUS_ARTIKEL } from '@/domain/editorial/artikel'
import { ambilDasbor } from '@/lib/editorial/dasbor'

import { TandaiDibaca } from './TandaiDibaca'

const tanggal = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )

const urlArtikel = (id: number) => `/admin/collections/articles/${id}`
const urlDaftarStatus = (status: string) =>
  `/admin/collections/articles?where[status][equals]=${status}`

/**
 * Dashboard editorial di atas dashboard bawaan (EDT-07, TDD §7.2): artikel saya per status,
 * catatan editor terakhir, notifikasi, dan (editor+) antrean review.
 */
export async function DasborEditorial({ payload, user }: ServerProps) {
  const u = user as unknown as PenggunaAkses | undefined
  if (!isAktif(u)) return null
  const data = await ambilDasbor(payload, u)
  const statusTerisi = STATUS_ARTIKEL.filter((s) => data.jumlahSaya[s] > 0)
  const totalSaya = statusTerisi.reduce((n, s) => n + data.jumlahSaya[s], 0)

  return (
    <div className="dasbor-editorial">
      {data.antreanReview && (
        <section className="dasbor-editorial__kartu" aria-labelledby="dasbor-antrean">
          <h2 id="dasbor-antrean">Antrean review</h2>
          <ul className="dasbor-editorial__angka">
            <li>
              <Link href={urlDaftarStatus('submitted')}>
                <strong>{data.antreanReview.submitted}</strong> menunggu review
              </Link>
            </li>
            <li>
              <Link href={urlDaftarStatus('in_review')}>
                <strong>{data.antreanReview.in_review}</strong> sedang direview
              </Link>
            </li>
          </ul>
        </section>
      )}

      <section className="dasbor-editorial__kartu" aria-labelledby="dasbor-saya">
        <h2 id="dasbor-saya">Artikel saya</h2>
        {totalSaya === 0 ? (
          <p>
            Belum ada artikel.{' '}
            <Link href="/admin/collections/articles/create">Tulis artikel pertama</Link>.
          </p>
        ) : (
          <>
            <ul className="dasbor-editorial__angka">
              {statusTerisi.map((s) => (
                <li key={s}>
                  <strong>{data.jumlahSaya[s]}</strong> {LABEL_STATUS[s]}
                </li>
              ))}
            </ul>
            <ul className="dasbor-editorial__daftar">
              {data.artikelSaya.map((a) => (
                <li key={a.id}>
                  <Link href={urlArtikel(a.id)}>{a.title}</Link>
                  <span className="dasbor-editorial__meta">
                    {LABEL_STATUS[a.status]} · diubah {tanggal(a.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {data.catatanTerakhir && !isEditorPlus(u) && (
          <div className="dasbor-editorial__catatan">
            <h3>Catatan editor terakhir</h3>
            <p>
              <Link href={urlArtikel(data.catatanTerakhir.idArtikel)}>
                {data.catatanTerakhir.judulArtikel}
              </Link>{' '}
              ({LABEL_STATUS[data.catatanTerakhir.toStatus]},{' '}
              {tanggal(data.catatanTerakhir.createdAt)})
            </p>
            <blockquote>{data.catatanTerakhir.notes}</blockquote>
          </div>
        )}
      </section>

      <section className="dasbor-editorial__kartu" aria-labelledby="dasbor-notifikasi">
        <div className="dasbor-editorial__kepala">
          <h2 id="dasbor-notifikasi">
            Notifikasi
            {data.belumDibaca > 0 && (
              <span className="dasbor-editorial__lencana">{data.belumDibaca} baru</span>
            )}
          </h2>
          {data.belumDibaca > 0 && <TandaiDibaca />}
        </div>
        {data.notifikasi.length === 0 ? (
          <p>Belum ada notifikasi.</p>
        ) : (
          <ul className="dasbor-editorial__daftar">
            {data.notifikasi.map((n) => (
              <li key={n.id} data-dibaca={n.readAt ? 'ya' : 'belum'}>
                {n.link ? <Link href={n.link}>{n.message}</Link> : <span>{n.message}</span>}
                <span className="dasbor-editorial__meta">
                  {n.readAt ? '' : 'Baru · '}
                  {tanggal(n.createdAt)}
                </span>
                {!n.readAt && <TandaiDibaca id={n.id} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
