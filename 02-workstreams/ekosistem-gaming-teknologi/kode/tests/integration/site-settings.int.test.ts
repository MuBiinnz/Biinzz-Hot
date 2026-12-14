import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

describe('site-settings', () => {
  it('bisa dibaca publik dengan nama situs bawaan', async () => {
    const s = await payload.findGlobal({ slug: 'site-settings', overrideAccess: false })
    expect(s.siteName).toBe('BiinzzHot')
    expect(s.adsEnabled).toBe(false)
  })

  it('editor tidak bisa mengubah pengaturan', async () => {
    const editor = await buatPengguna(payload, 'editor')
    await expect(
      payload.updateGlobal({
        slug: 'site-settings',
        overrideAccess: false,
        user: editor,
        data: { tagline: 'x' },
      }),
    ).rejects.toThrow()
  })

  it('admin bisa mengubah pengaturan; URL sosial wajib https', async () => {
    const admin = await buatPengguna(payload, 'admin')
    const s = await payload.updateGlobal({
      slug: 'site-settings',
      overrideAccess: false,
      user: admin,
      data: { tagline: 'Berita gaming & teknologi' },
    })
    expect(s.tagline).toBe('Berita gaming & teknologi')

    await expect(
      payload.updateGlobal({
        slug: 'site-settings',
        overrideAccess: false,
        user: admin,
        data: { sosial: [{ platform: 'youtube', url: 'http://youtube.com/x' }] },
      }),
    ).rejects.toThrow()
  })
})
