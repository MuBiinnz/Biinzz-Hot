import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

// TDD §8: audit untuk penghapusan apa pun dan perubahan site settings (termasuk kill switch iklan).

let payload: Payload
let admin: User

const auditTerakhir = async (entityType: string, entityId: string | number) =>
  (
    await payload.find({
      collection: 'audit-logs',
      overrideAccess: true,
      depth: 0,
      sort: '-createdAt',
      limit: 10,
      where: {
        and: [{ entityType: { equals: entityType } }, { entityId: { equals: String(entityId) } }],
      },
    })
  ).docs

beforeAll(async () => {
  payload = await getTestPayload()
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
})

describe('audit penghapusan', () => {
  it('kampanye dan tag yang dihapus tercatat dengan aktor dan judul', async () => {
    const pengiklan = await payload.create({
      collection: 'advertisers',
      overrideAccess: true,
      data: { companyName: 'PT Audit', contactName: 'A', email: 'audit@test.local' } as never,
    })
    const kampanye = await payload.create({
      collection: 'campaigns',
      overrideAccess: true,
      data: {
        advertiser: pengiklan.id,
        name: 'Kampanye dihapus',
        startAt: '2026-12-20T00:00:00.000Z',
        endAt: '2026-12-21T00:00:00.000Z',
        agreedPrice: 0,
      } as never,
    })
    await payload.delete({ collection: 'campaigns', id: kampanye.id, user: admin })
    const [log] = await auditTerakhir('campaigns', kampanye.id)
    expect(log).toMatchObject({
      action: 'campaigns.dihapus',
      actor: admin.id,
      meta: { judul: 'Kampanye dihapus' },
    })

    const tag = await payload.create({
      collection: 'tags',
      overrideAccess: true,
      data: { name: 'Tag audit hapus' } as never,
    })
    await payload.delete({ collection: 'tags', id: tag.id, user: admin })
    expect((await auditTerakhir('tags', tag.id))[0]).toMatchObject({
      action: 'tags.dihapus',
      meta: { judul: 'Tag audit hapus' },
    })
  })

  it('lead yang dihapus tercatat tanpa nama atau email', async () => {
    const lead = await payload.create({
      collection: 'contact-leads',
      overrideAccess: true,
      data: {
        name: 'Nama Pribadi',
        email: 'pribadi@test.local',
        message: 'Halo',
        source: 'kontak',
        consentAt: new Date().toISOString(),
      } as never,
    })
    await payload.delete({ collection: 'contact-leads', id: lead.id, user: admin })
    const [log] = await auditTerakhir('contact-leads', lead.id)
    expect(log.action).toBe('contact-leads.dihapus')
    expect(log.meta).toEqual({})
    expect(JSON.stringify(log)).not.toMatch(/Nama Pribadi|pribadi@test/)
  })

  it('penghapusan yang ditolak tidak tercatat', async () => {
    const pengiklan = await payload.create({
      collection: 'advertisers',
      overrideAccess: true,
      data: { companyName: 'PT Punya Kampanye', contactName: 'B', email: 'b@test.local' } as never,
    })
    await payload.create({
      collection: 'campaigns',
      overrideAccess: true,
      data: {
        advertiser: pengiklan.id,
        name: 'Kampanye penahan',
        startAt: '2026-12-20T00:00:00.000Z',
        endAt: '2026-12-21T00:00:00.000Z',
        agreedPrice: 0,
      } as never,
    })
    await expect(
      payload.delete({ collection: 'advertisers', id: pengiklan.id, user: admin }),
    ).rejects.toThrow()
    expect(await auditTerakhir('advertisers', pengiklan.id)).toHaveLength(0)
  })
})

describe('audit pengaturan situs', () => {
  const setel = (data: Record<string, unknown>) =>
    payload.updateGlobal({ slug: 'site-settings', data: data as never, user: admin })

  it('kill switch dicatat dengan nilai sebelum dan sesudah; tanpa perubahan tidak dicatat', async () => {
    await setel({ adsEnabled: false })
    const awal = (await auditTerakhir('site-settings', 'site-settings')).length

    await setel({ adsEnabled: true })
    const [nyala] = await auditTerakhir('site-settings', 'site-settings')
    expect(nyala).toMatchObject({
      action: 'site-settings.diubah',
      actor: admin.id,
      meta: { field: ['adsEnabled'], adsEnabled: { dari: false, ke: true } },
    })

    await setel({ adsEnabled: true })
    await setel({ adsEnabled: false })
    const logs = await auditTerakhir('site-settings', 'site-settings')
    expect(logs.length).toBe(Math.min(awal + 2, 10))
    expect(logs[0].meta).toMatchObject({ adsEnabled: { dari: true, ke: false } })
  })

  it('perubahan field lain mencatat nama field-nya', async () => {
    const lama = (await payload.findGlobal({ slug: 'site-settings' })).tagline ?? ''
    await setel({ tagline: `${lama} (uji audit)` })
    expect((await auditTerakhir('site-settings', 'site-settings'))[0].meta).toEqual({
      field: ['tagline'],
    })
    await setel({ tagline: lama })
  })
})
