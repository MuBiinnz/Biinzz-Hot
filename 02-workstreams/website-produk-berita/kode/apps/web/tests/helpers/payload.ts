import type { Payload } from 'payload'
import type { User } from '@/payload-types'

let instancia: Payload | undefined

export async function getTestPayload(): Promise<Payload> {
  if (instancia) return instancia
  const uriTes = process.env.DATABASE_URI_TEST
  if (!uriTes) throw new Error('DATABASE_URI_TEST belum diatur')
  process.env.DATABASE_URI = uriTes
  const { getPayload } = await import('payload')
  const { default: config } = await import('@/payload.config')
  instancia = await getPayload({ config })
  return instancia
}

export async function bersihkan(payload: Payload): Promise<void> {
  // Urutan terbalik: koleksi yang merujuk (mis. artikel -> users/media) dihapus lebih dulu.
  for (const { slug } of [...payload.config.collections].reverse()) {
    await payload.delete({ collection: slug, where: { id: { exists: true } }, overrideAccess: true })
  }
}

export async function buatUser(
  payload: Payload,
  data: Partial<User> & { role: User['role']; status?: User['status'] },
): Promise<User> {
  const acak = Math.random().toString(36).slice(2, 10)
  return payload.create({
    collection: 'users',
    data: {
      email: `${acak}@contoh.test`,
      password: `Sandi-${acak}-9!`,
      nama: `Pengguna ${acak}`,
      status: 'disetujui',
      ...data,
    },
    overrideAccess: true,
    context: { percayaiPengisianUser: true },
  })
}
