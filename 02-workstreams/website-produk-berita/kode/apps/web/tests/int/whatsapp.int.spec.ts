import { describe, expect, it } from 'vitest'
import { buatTautanWhatsApp } from '@/lib/whatsapp'

const dasar = {
  id: 42,
  nama: 'Budi',
  namaUsaha: 'Toko Maju',
  paketNama: 'Paket Bisnis',
  jenisWebsite: 'toko-online',
  anggaranKisaran: '2-5jt',
  keinginanDesain: 'Bersih dan modern',
}

const teks = (url: string) => new URL(url).searchParams.get('text')

describe('buatTautanWhatsApp', () => {
  it('diawali wa.me dengan nomor admin', () => {
    expect(buatTautanWhatsApp('6281234567890', dasar).startsWith('https://wa.me/6281234567890?text=')).toBe(true)
  })

  it('pesan persis sesuai format dan memakai label', () => {
    const url = buatTautanWhatsApp('6281234567890', dasar)
    const text = decodeURIComponent(url.split('?text=')[1])
    expect(text).toBe(
      [
        'Halo, saya ingin konsultasi pembuatan website.',
        'No. brief: #42',
        'Nama: Budi',
        'Usaha: Toko Maju',
        'Paket: Paket Bisnis',
        'Jenis website: Toko online',
        'Anggaran: Rp2–5 juta',
        'Keinginan desain: Bersih dan modern',
      ].join('\n'),
    )
    expect(url).toContain('No.%20brief')
  })

  it('tanpa paket menulis "Belum memilih"', () => {
    const url = buatTautanWhatsApp('6281234567890', { ...dasar, paketNama: undefined })
    expect(teks(url)).toContain('Paket: Belum memilih')
  })

  it('karakter khusus dan emoji kembali utuh', () => {
    const desain = 'Warna biru & hijau\n#minimalis 😊'
    const url = buatTautanWhatsApp('6281234567890', { ...dasar, keinginanDesain: desain })
    const text = decodeURIComponent(url.split('?text=')[1])
    expect(text.endsWith(`Keinginan desain: ${desain}`)).toBe(true)
  })

  it('keinginan desain 600 karakter dipotong 500 + …', () => {
    const url = buatTautanWhatsApp('6281234567890', { ...dasar, keinginanDesain: 'a'.repeat(600) })
    const text = decodeURIComponent(url.split('?text=')[1])
    expect(text.endsWith(`Keinginan desain: ${'a'.repeat(500)}…`)).toBe(true)
  })

  it('emoji di batas 500 tidak memecah surrogate dan tidak melempar', () => {
    const desain = 'a'.repeat(499) + '😊' + 'b'
    let url = ''
    expect(() => {
      url = buatTautanWhatsApp('6281234567890', { ...dasar, keinginanDesain: desain })
    }).not.toThrow()
    expect(decodeURIComponent(url.split('?text=')[1]).endsWith('😊…')).toBe(true)
  })

  it('surrogate tunggal di field lain tidak melempar', () => {
    let url = ''
    expect(() => {
      url = buatTautanWhatsApp('6281234567890', { ...dasar, nama: '\uD83D' })
    }).not.toThrow()
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('Nama: \uFFFD\n')
  })
})
