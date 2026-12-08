// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

describe('login berdasar status akun', () => {
  let payload: Payload
  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
  })

  const login = (email: string, password: string) => payload.login({ collection: 'users', data: { email, password } })
  const buat = async (role: 'admin' | 'penulis', status: 'menunggu' | 'ditolak' | 'dibekukan' | 'disetujui') => {
    const email = `${role}-${status}@contoh.test`
    await buatUser(payload, { role, status, email, password: 'sandi-aman-123' })
    return email
  }

  it('menolak akun menunggu, ditolak, dan dibekukan dengan 403', async () => {
    for (const status of ['menunggu', 'ditolak', 'dibekukan'] as const) {
      const email = await buat('penulis', status)
      await expect(login(email, 'sandi-aman-123')).rejects.toMatchObject({
        status: 403,
        message: 'Akun Anda belum disetujui admin.',
      })
    }
  })

  it('mengizinkan akun disetujui dan admin', async () => {
    expect((await login(await buat('penulis', 'disetujui'), 'sandi-aman-123')).token).toBeTruthy()
    expect((await login(await buat('admin', 'disetujui'), 'sandi-aman-123')).token).toBeTruthy()
  })
})
