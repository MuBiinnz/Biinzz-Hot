// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getTestPayload } from '../helpers/payload'
import type { User } from '@/payload-types'

describe('konfigurasi panel per peran', () => {
  const peran = async (slug: string, role: User['role']) => {
    const payload = await getTestPayload()
    const c = payload.collections[slug as 'artikel'].config.admin
    const hidden = c.hidden
    return typeof hidden === 'function' ? hidden({ user: { role } as never }) : Boolean(hidden)
  }

  it('penulis hanya melihat Artikel dan Media', async () => {
    expect(await peran('artikel', 'penulis')).toBe(false)
    expect(await peran('media', 'penulis')).toBe(false)
    for (const s of ['produk', 'users', 'paket', 'faq', 'brief', 'laporan', 'kategori', 'jenis-produk']) {
      expect(await peran(s, 'penulis')).toBe(true)
    }
  })

  it('developer hanya melihat Produk dan Media', async () => {
    expect(await peran('produk', 'developer')).toBe(false)
    expect(await peran('media', 'developer')).toBe(false)
    for (const s of ['artikel', 'users', 'paket', 'faq', 'brief', 'laporan', 'kategori', 'jenis-produk']) {
      expect(await peran(s, 'developer')).toBe(true)
    }
  })

  it('admin melihat semuanya', async () => {
    for (const s of ['artikel', 'produk', 'users', 'media', 'paket', 'faq', 'brief', 'laporan', 'kategori', 'jenis-produk']) {
      expect(await peran(s, 'admin')).toBe(false)
    }
  })

  it('filter daftar membatasi kontributor ke miliknya, admin tanpa filter', async () => {
    const payload = await getTestPayload()
    const filter = async (slug: string, user: unknown) =>
      payload.collections[slug as 'artikel'].config.admin.baseFilter?.({
        req: { user } as never,
        limit: 10,
        page: 1,
        sort: '',
      })
    expect(await filter('artikel', { id: 7, role: 'penulis' })).toEqual({ penulis: { equals: 7 } })
    expect(await filter('produk', { id: 8, role: 'developer' })).toEqual({ pemilik: { equals: 8 } })
    expect(await filter('artikel', { id: 1, role: 'admin' })).toBeNull()
    expect(await filter('produk', { id: 1, role: 'admin' })).toBeNull()
  })
})
