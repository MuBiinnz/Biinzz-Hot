import { beforeEach, describe, expect, it } from 'vitest'
import { bersihkan, getTestPayload } from '../helpers/payload'

describe('kesehatan', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('payload terhubung ke database tes', async () => {
    const payload = await getTestPayload()
    const res = await payload.find({ collection: 'users', limit: 1 })
    expect(res.totalDocs).toBe(0)
  })
})
