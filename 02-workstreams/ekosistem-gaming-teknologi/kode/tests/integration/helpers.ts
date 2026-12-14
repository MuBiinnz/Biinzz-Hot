import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import type { User } from '@/payload-types'

export const getTestPayload = (): Promise<Payload> => getPayload({ config })

let nomor = 0

/** Membuat pengguna lewat jalur sistem (overrideAccess) untuk menyiapkan skenario test. */
export async function buatPengguna(
  payload: Payload,
  role: User['role'],
  tambahan: Partial<User> = {},
): Promise<User> {
  nomor += 1
  return payload.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      name: `${role} ${nomor}`,
      email: `${role}-${nomor}-${Date.now()}@test.local`,
      password: 'kata-sandi-test-123',
      role,
      status: 'aktif',
      ...tambahan,
    },
  })
}
