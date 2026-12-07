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

const label = (peta: Record<string, string>, kode: string) => peta[kode] ?? kode

export function buatTautanWhatsApp(nomorAdmin: string, brief: DataBriefWa): string {
  const desain =
    brief.keinginanDesain.length > BATAS_DESAIN
      ? `${brief.keinginanDesain.slice(0, BATAS_DESAIN)}…`
      : brief.keinginanDesain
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
  return `https://wa.me/${nomorAdmin}?text=${encodeURIComponent(pesan)}`
}
