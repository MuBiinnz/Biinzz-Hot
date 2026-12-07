import type { Payload } from 'payload'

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
  for (const { slug } of payload.config.collections) {
    await payload.delete({ collection: slug, where: { id: { exists: true } }, overrideAccess: true })
  }
}
