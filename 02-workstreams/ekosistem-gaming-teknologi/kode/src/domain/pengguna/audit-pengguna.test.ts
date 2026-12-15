import { describe, expect, it } from 'vitest'

import { bolehMengundang, perubahanSensitif } from './audit-pengguna'

describe('perubahanSensitif', () => {
  it('mencatat perubahan peran, status, dan izin iklan', () => {
    expect(
      perubahanSensitif(
        { role: 'contributor', status: 'aktif', canManageAds: false },
        { role: 'editor', status: 'nonaktif', canManageAds: true },
      ),
    ).toEqual([
      { action: 'pengguna.peran', meta: { dari: 'contributor', ke: 'editor' } },
      { action: 'pengguna.status', meta: { dari: 'aktif', ke: 'nonaktif' } },
      { action: 'pengguna.izin-iklan', meta: { dari: false, ke: true } },
    ])
  })

  it('tanpa perubahan sensitif = kosong; undefined dan null dianggap sama', () => {
    expect(
      perubahanSensitif({ role: 'editor', status: 'aktif' }, { role: 'editor', status: 'aktif' }),
    ).toEqual([])
    expect(perubahanSensitif({ canManageAds: null }, {})).toEqual([])
  })
})

describe('bolehMengundang', () => {
  const sa = { id: 1, role: 'super-admin' as const, status: 'aktif' as const }
  const admin = { id: 2, role: 'admin' as const, status: 'aktif' as const }
  const editor = { id: 3, role: 'editor' as const, status: 'aktif' as const }

  it('admin+ boleh mengundang akun lain; admin tidak untuk super-admin', () => {
    expect(bolehMengundang(sa, { id: 9, role: 'admin' })).toBe(true)
    expect(bolehMengundang(admin, { id: 9, role: 'contributor' })).toBe(true)
    expect(bolehMengundang(admin, { id: 1, role: 'super-admin' })).toBe(false)
  })

  it('editor, contributor, akun nonaktif, dan diri sendiri ditolak', () => {
    expect(bolehMengundang(editor, { id: 9, role: 'contributor' })).toBe(false)
    expect(bolehMengundang({ ...admin, status: 'nonaktif' }, { id: 9, role: 'contributor' })).toBe(
      false,
    )
    expect(bolehMengundang(admin, { id: 2, role: 'admin' })).toBe(false)
    expect(bolehMengundang(null, { id: 9, role: 'contributor' })).toBe(false)
  })
})
