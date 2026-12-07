import { LABEL_ANGGARAN, LABEL_JENIS_WEBSITE } from '@/lib/labelBrief'

const BATAS_DESAIN = 500

export type DataBriefWa = {
  id: number | string
  nama: string
  namaUsaha: string
  paketNama?: string
  jenisWebsite: string
  anggaranKisaran: string
  keinginanDesain: string
}

// Surrogate tunggal membuat encodeURIComponent melempar URIError.
const bersihkanSurrogate = (s: string) =>
  s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD')

const label = (peta: Record<string, string>, kode: string) => peta[kode] ?? kode

export function buatTautanWhatsApp(nomorAdmin: string, brief: DataBriefWa): string {
  const titik = Array.from(brief.keinginanDesain)
  const desain =
    titik.length > BATAS_DESAIN ? `${titik.slice(0, BATAS_DESAIN).join('')}…` : brief.keinginanDesain
  const pesan = [
    'Halo, saya ingin konsultasi pembuatan website.',
    `No. brief: #${brief.id}`,
    `Nama: ${brief.nama}`,
    `Usaha: ${brief.namaUsaha}`,
    `Paket: ${brief.paketNama ?? 'Belum memilih'}`,
    `Jenis website: ${label(LABEL_JENIS_WEBSITE, brief.jenisWebsite)}`,
    `Anggaran: ${label(LABEL_ANGGARAN, brief.anggaranKisaran)}`,
    `Keinginan desain: ${desain}`,
  ].join('\n')
  return `https://wa.me/${nomorAdmin}?text=${encodeURIComponent(bersihkanSurrogate(pesan))}`
}
