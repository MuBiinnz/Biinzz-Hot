import { revalidateTag } from 'next/cache'
import type { CollectionConfig, GlobalConfig } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Articles } from '@/collections/Articles'
import { Categories } from '@/collections/Categories'
import { ContactLeads } from '@/collections/ContactLeads'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { PortfolioItems } from '@/collections/PortfolioItems'
import { Services } from '@/collections/Services'
import { Tags } from '@/collections/Tags'
import { Users } from '@/collections/Users'
import { SiteSettings } from '@/globals/SiteSettings'

import { TAG_KONTEN } from './cache'
import {
  hookRevalidasiGlobal,
  hookRevalidasiHapus,
  hookRevalidasiPenulis,
  hookRevalidasiUbah,
  revalidasiKonten,
} from './revalidasi'

vi.mock('next/cache', () => ({ revalidateTag: vi.fn(), unstable_cache: vi.fn() }))
const revalidate = vi.mocked(revalidateTag)

// Kurung kurawal wajib: fungsi yang dikembalikan beforeEach dijalankan Vitest sebagai cleanup.
beforeEach(() => {
  revalidate.mockReset()
})

describe('revalidasiKonten', () => {
  it('menghapus tag konten seketika', () => {
    revalidasiKonten('articles')
    expect(revalidate).toHaveBeenCalledWith(TAG_KONTEN, { expire: 0 })
  })

  it('di luar runtime Next (seed/CLI) tidak melempar galat', () => {
    revalidate.mockImplementation(() => {
      throw new Error('Invariant: static generation store missing')
    })
    expect(() => revalidasiKonten('seed')).not.toThrow()
  })
})

describe('hookRevalidasiPenulis', () => {
  const panggil = (operation: 'create' | 'update', doc: object, previousDoc: object) =>
    // @ts-expect-error argumen hook dipangkas ke field yang dipakai
    hookRevalidasiPenulis({ operation, doc, previousDoc })

  it('perubahan profil publik menghapus cache', () => {
    panggil('update', { name: 'Baru', bio: 'x' }, { name: 'Lama', bio: 'x' })
    expect(revalidate).toHaveBeenCalledTimes(1)
  })

  it('perubahan non-publik (peran, status) dan user baru tidak menghapus cache', () => {
    panggil('update', { name: 'A', role: 'editor' }, { name: 'A', role: 'contributor' })
    panggil('create', { name: 'B' }, {})
    expect(revalidate).not.toHaveBeenCalled()
  })
})

describe('registrasi hook', () => {
  const publik: CollectionConfig[] = [
    Articles,
    Categories,
    Tags,
    Media,
    Services,
    PortfolioItems,
    Pages,
  ]

  it.each(publik.map((k) => [k.slug, k] as const))(
    '%s menghapus cache saat diubah/dihapus',
    (_, k) => {
      expect(k.hooks?.afterChange).toContain(hookRevalidasiUbah)
      expect(k.hooks?.afterDelete).toContain(hookRevalidasiHapus)
    },
  )

  it('users memakai hook penulis; pengaturan situs memakai hook global', () => {
    expect(Users.hooks?.afterChange).toContain(hookRevalidasiPenulis)
    expect((SiteSettings as GlobalConfig).hooks?.afterChange).toContain(hookRevalidasiGlobal)
  })

  it('lead kontak (privat) tidak menyentuh cache publik', () => {
    expect(ContactLeads.hooks?.afterChange ?? []).not.toContain(hookRevalidasiUbah)
  })
})
