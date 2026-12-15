import type { Payload } from 'payload'

/**
 * 8 layanan dari dokumen induk §1.6 (pilar A). Ringkasan hanya menjelaskan jenis pekerjaan,
 * tanpa klaim angka atau janji hasil; pemilik melengkapinya di admin.
 */
export const LAYANAN_AWAL = [
  [
    'Company Profile',
    'Website profil perusahaan untuk memperkenalkan bisnis, layanan, dan kontak.',
  ],
  ['Portal Berita', 'Situs berita dengan kategori, penulis, dan alur terbit untuk tim redaksi.'],
  ['E-Commerce', 'Toko online dengan katalog produk, keranjang, dan pengelolaan pesanan.'],
  ['Landing Page', 'Halaman tunggal untuk kampanye, peluncuran produk, atau pendaftaran.'],
  [
    'Web App',
    'Aplikasi berbasis web sesuai alur kerja bisnis, dari dashboard sampai sistem internal.',
  ],
  ['Mobile App', 'Aplikasi Android dan iOS untuk pelanggan atau tim internal.'],
  ['Maintenance', 'Perawatan website dan aplikasi: pembaruan, perbaikan, dan pemantauan.'],
  ['Solusi Khusus', 'Kebutuhan digital lain yang tidak masuk paket di atas, dibahas per proyek.'],
] as const

/** Idempoten (dicocokkan lewat nama). `published` diatur pemanggil: dev true, production false. */
export async function pastikanLayananAwal(payload: Payload, published: boolean) {
  const hasil = []
  for (const [i, [title, summary]] of LAYANAN_AWAL.entries()) {
    const ada = await payload.find({
      collection: 'services',
      overrideAccess: true,
      where: { title: { equals: title } },
      limit: 1,
    })
    hasil.push(
      ada.docs[0] ??
        (await payload.create({
          collection: 'services',
          overrideAccess: true,
          data: { title, summary, order: i + 1, published },
        })),
    )
  }
  return hasil
}
