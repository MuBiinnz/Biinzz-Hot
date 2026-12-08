import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTestPayload } from '../helpers/payload'

async function panggil() {
  const { GET } = await import('@/app/(payload)/api/sehat/route')
  return GET()
}

describe('GET /api/sehat', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('200 dengan { ok: true, db: true } saat database hidup', async () => {
    await getTestPayload()
    const res = await panggil()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, db: true })
  })

  it('503 dengan { ok: false, db: false } tanpa membocorkan detail error saat database gagal', async () => {
    const payload = await getTestPayload()
    vi.spyOn(payload.db.drizzle, 'execute').mockRejectedValueOnce(
      new Error('password authentication failed for user rahasia'),
    )
    const res = await panggil()
    expect(res.status).toBe(503)
    const teks = await res.text()
    expect(JSON.parse(teks)).toEqual({ ok: false, db: false })
    expect(teks).not.toContain('rahasia')
  })
})
