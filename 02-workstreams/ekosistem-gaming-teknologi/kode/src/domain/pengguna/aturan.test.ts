import { describe, expect, it } from 'vitest'

import { periksaPerubahanPengguna, type Aktor } from './aturan'

const superAdmin: Aktor = { id: 1, role: 'super-admin', status: 'aktif' }
const admin: Aktor = { id: 2, role: 'admin', status: 'aktif' }
const editor: Aktor = { id: 3, role: 'editor', status: 'aktif' }

describe('periksaPerubahanPengguna', () => {
  it('mengizinkan operasi sistem tanpa aktor (seed, first user)', () => {
    expect(
      periksaPerubahanPengguna({ actor: null, operation: 'create', data: { role: 'super-admin' } }),
    ).toBeNull()
  })

  it('super-admin boleh membuat super-admin lain', () => {
    expect(
      periksaPerubahanPengguna({
        actor: superAdmin,
        operation: 'create',
        data: { role: 'super-admin' },
      }),
    ).toBeNull()
  })

  it('admin tidak boleh membuat super-admin', () => {
    expect(
      periksaPerubahanPengguna({
        actor: admin,
        operation: 'create',
        data: { role: 'super-admin' },
      }),
    ).toMatch(/super-admin/)
  })

  it('admin tidak boleh menaikkan pengguna menjadi super-admin', () => {
    expect(
      periksaPerubahanPengguna({
        actor: admin,
        operation: 'update',
        original: { id: 9, role: 'editor', status: 'aktif' },
        data: { role: 'super-admin' },
      }),
    ).toMatch(/super-admin/)
  })

  it('admin tidak boleh mengubah akun super-admin', () => {
    expect(
      periksaPerubahanPengguna({
        actor: admin,
        operation: 'update',
        original: { id: 1, role: 'super-admin', status: 'aktif' },
        data: { name: 'Baru' },
      }),
    ).toMatch(/super-admin/)
  })

  it('admin boleh mengubah editor menjadi contributor', () => {
    expect(
      periksaPerubahanPengguna({
        actor: admin,
        operation: 'update',
        original: { id: 3, role: 'editor', status: 'aktif' },
        data: { role: 'contributor' },
      }),
    ).toBeNull()
  })

  it('super-admin tidak boleh menurunkan peran dirinya sendiri', () => {
    expect(
      periksaPerubahanPengguna({
        actor: superAdmin,
        operation: 'update',
        original: superAdmin,
        data: { role: 'admin' },
      }),
    ).toMatch(/sendiri/)
  })

  it('super-admin tidak boleh menonaktifkan dirinya sendiri', () => {
    expect(
      periksaPerubahanPengguna({
        actor: superAdmin,
        operation: 'update',
        original: superAdmin,
        data: { status: 'nonaktif' },
      }),
    ).toMatch(/sendiri/)
  })

  it('pengguna biasa boleh mengubah profilnya sendiri', () => {
    expect(
      periksaPerubahanPengguna({
        actor: editor,
        operation: 'update',
        original: editor,
        data: { name: 'Editor Baru' },
      }),
    ).toBeNull()
  })
})
