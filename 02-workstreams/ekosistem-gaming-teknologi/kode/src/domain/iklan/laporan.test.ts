import { describe, expect, it } from 'vitest'

import {
  RENTANG_MAKS_HARI,
  awalHariWib,
  bacaRentang,
  daftarTanggal,
  rentangBawaan,
  susunLaporan,
  tanggalWib,
  type BarisEvent,
} from './laporan'
import { formatCtr } from './metrik'

describe('tanggal WIB', () => {
  it('pergantian hari WIB terjadi pukul 17.00 UTC', () => {
    expect(tanggalWib(new Date('2026-12-15T16:59:59.999Z'))).toBe('2026-12-15')
    expect(tanggalWib(new Date('2026-12-15T17:00:00.000Z'))).toBe('2026-12-16')
    expect(tanggalWib(new Date('2026-12-31T18:00:00.000Z'))).toBe('2027-01-01')
  })

  it('awal hari WIB = 00.00+07:00', () => {
    expect(awalHariWib('2026-12-16')?.toISOString()).toBe('2026-12-15T17:00:00.000Z')
    expect(awalHariWib('2026-02-30')).toBeNull()
    expect(awalHariWib('16-12-2026')).toBeNull()
    expect(awalHariWib('2026-12-16T00:00')).toBeNull()
  })

  it('daftar tanggal inklusif, melewati akhir bulan dan tahun', () => {
    expect(daftarTanggal('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(daftarTanggal('2026-12-16', '2026-12-16')).toEqual(['2026-12-16'])
  })
})

describe('rentang', () => {
  const kampanye = { startAt: '2026-12-01T01:00:00.000Z', endAt: '2026-12-31T17:00:00.000Z' }

  it('bawaan: mulai kampanye sampai hari ini bila kampanye masih berjalan', () => {
    expect(rentangBawaan(kampanye, new Date('2026-12-16T05:00:00Z'))).toEqual({
      dari: '2026-12-01',
      sampai: '2026-12-16',
    })
  })

  it('bawaan: berhenti di hari terakhir kampanye (selesai 00.00 WIB tidak ikut)', () => {
    expect(rentangBawaan(kampanye, new Date('2027-02-01T00:00:00Z'))).toEqual({
      dari: '2026-12-01',
      sampai: '2026-12-31',
    })
  })

  it('bawaan: kampanye belum mulai = satu hari di tanggal mulai', () => {
    expect(rentangBawaan(kampanye, new Date('2026-11-01T00:00:00Z'))).toEqual({
      dari: '2026-12-01',
      sampai: '2026-12-01',
    })
  })

  it('bawaan: kampanye sangat panjang dipotong ke rentang maksimum', () => {
    const r = rentangBawaan(
      { startAt: '2024-01-01T00:00:00Z', endAt: '2027-01-01T00:00:00Z' },
      new Date('2026-12-16T05:00:00Z'),
    )
    expect(r.sampai).toBe('2026-12-16')
    expect(daftarTanggal(r.dari, r.sampai)).toHaveLength(RENTANG_MAKS_HARI)
  })

  it('query kosong memakai bawaan; instan query setengah-terbuka di batas WIB', () => {
    const h = bacaRentang({}, { dari: '2026-12-01', sampai: '2026-12-02' })
    expect(h.ok && h.rentang.mulai.toISOString()).toBe('2026-11-30T17:00:00.000Z')
    expect(h.ok && h.rentang.akhir.toISOString()).toBe('2026-12-02T17:00:00.000Z')
  })

  it('menolak format salah, urutan terbalik, dan rentang terlalu panjang', () => {
    const b = { dari: '2026-12-01', sampai: '2026-12-02' }
    expect(bacaRentang({ dari: '2026-13-01' }, b)).toMatchObject({ ok: false })
    expect(bacaRentang({ dari: '2026-12-05', sampai: '2026-12-04' }, b)).toEqual({
      ok: false,
      pesan: 'Tanggal awal tidak boleh setelah tanggal akhir.',
    })
    expect(bacaRentang({ dari: '2025-12-15', sampai: '2026-12-15' }, b)).toMatchObject({
      ok: true,
    })
    expect(bacaRentang({ dari: '2025-12-14', sampai: '2026-12-15' }, b)).toMatchObject({
      ok: false,
    })
  })
})

describe('susunLaporan', () => {
  const label = {
    creative: [
      { id: 1, nama: 'Banner A' },
      { id: 2, nama: 'Banner B' },
      { id: 3, nama: 'Belum tayang' },
    ],
    slot: [
      { id: 10, nama: 'Beranda atas' },
      { id: 11, nama: 'Artikel tengah' },
    ],
  }
  const e = (
    creative: number,
    slot: number,
    tanggal: string,
    jenis: BarisEvent['jenis'],
    jumlah: number,
  ): BarisEvent => ({ creative, slot, tanggal, jenis, jumlah })

  const baris = [
    e(1, 10, '2026-12-01', 'impression', 200),
    e(1, 10, '2026-12-01', 'click', 5),
    e(1, 11, '2026-12-03', 'impression', 100),
    e(2, 10, '2026-12-03', 'impression', 50),
    e(2, 10, '2026-12-03', 'click', 1),
  ]
  const laporan = susunLaporan(baris, { dari: '2026-12-01', sampai: '2026-12-03' }, label)

  it('total dan CTR', () => {
    expect(laporan.total).toEqual({ impresi: 350, klik: 6, ctr: 6 / 350 })
    expect(formatCtr(laporan.total.klik, laporan.total.impresi)).toBe('1,71%')
  })

  it('per creative: urut impresi, creative tanpa event tetap muncul dengan CTR 0', () => {
    expect(laporan.perCreative).toEqual([
      { id: 1, nama: 'Banner A', impresi: 300, klik: 5, ctr: 5 / 300 },
      { id: 2, nama: 'Banner B', impresi: 50, klik: 1, ctr: 0.02 },
      { id: 3, nama: 'Belum tayang', impresi: 0, klik: 0, ctr: 0 },
    ])
    expect(formatCtr(0, 0)).toBe('—')
  })

  it('per slot', () => {
    expect(laporan.perSlot.map((s) => [s.nama, s.impresi, s.klik])).toEqual([
      ['Beranda atas', 250, 6],
      ['Artikel tengah', 100, 0],
    ])
  })

  it('per hari: semua tanggal rentang muncul, hari kosong bernilai 0', () => {
    expect(laporan.perHari).toEqual([
      { tanggal: '2026-12-01', impresi: 200, klik: 5, ctr: 0.025 },
      { tanggal: '2026-12-02', impresi: 0, klik: 0, ctr: 0 },
      { tanggal: '2026-12-03', impresi: 150, klik: 1, ctr: 1 / 150 },
    ])
  })

  it('klik tanpa impresi (beacon gagal/adblock) tidak membuat CTR tak hingga', () => {
    const l = susunLaporan([e(1, 10, '2026-12-01', 'click', 2)], laporan, label)
    expect(l.total).toEqual({ impresi: 0, klik: 2, ctr: 0 })
  })

  it('creative/slot yang tidak dikenal tetap dihitung dengan nama pengganti', () => {
    const l = susunLaporan(
      [{ creative: null, slot: 99, tanggal: '2026-12-01', jenis: 'impression', jumlah: 3 }],
      { dari: '2026-12-01', sampai: '2026-12-01' },
      { creative: [], slot: [] },
    )
    expect(l.perCreative[0]).toMatchObject({ nama: 'Creative terhapus', impresi: 3 })
    expect(l.perSlot[0]).toMatchObject({ nama: 'Slot #99', impresi: 3 })
  })
})
