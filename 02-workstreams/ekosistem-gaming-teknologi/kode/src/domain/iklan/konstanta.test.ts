import { describe, expect, it } from 'vitest'

import { bolehKelolaIklan } from '@/access/iklan'

import { cekPeriode, totalLunas } from './konstanta'

describe('totalLunas', () => {
  it('hanya menjumlah pembayaran berstatus lunas', () => {
    expect(
      totalLunas([
        { amount: 300, status: 'lunas' },
        { amount: 200, status: 'menunggu' },
        { amount: 100, status: 'batal' },
        { amount: 50, status: 'lunas' },
      ]),
    ).toBe(350)
    expect(totalLunas(null)).toBe(0)
    expect(totalLunas([{ amount: null, status: 'lunas' }])).toBe(0)
  })
})

describe('cekPeriode', () => {
  it('menolak tanggal kosong, rusak, terbalik, atau sama', () => {
    expect(cekPeriode(null, '2027-01-02')).not.toBe(true)
    expect(cekPeriode('bukan tanggal', '2027-01-02')).not.toBe(true)
    expect(cekPeriode('2027-01-02', '2027-01-01')).not.toBe(true)
    expect(cekPeriode('2027-01-01T00:00:00Z', '2027-01-01T00:00:00Z')).not.toBe(true)
    expect(cekPeriode('2027-01-01T00:00:00Z', '2027-01-01T00:00:01Z')).toBe(true)
  })
})

describe('bolehKelolaIklan', () => {
  const u = (role: string, extra: object = {}) => ({ id: 1, role, status: 'aktif', ...extra })
  it('admin+ selalu; editor hanya dengan flag; contributor tidak pernah; nonaktif tidak', () => {
    expect(bolehKelolaIklan(u('super-admin'))).toBe(true)
    expect(bolehKelolaIklan(u('admin'))).toBe(true)
    expect(bolehKelolaIklan(u('editor'))).toBe(false)
    expect(bolehKelolaIklan(u('editor', { canManageAds: true }))).toBe(true)
    expect(bolehKelolaIklan(u('contributor', { canManageAds: true }))).toBe(false)
    expect(bolehKelolaIklan(u('editor', { canManageAds: true, status: 'nonaktif' }))).toBe(false)
    expect(bolehKelolaIklan(null)).toBe(false)
  })
})
