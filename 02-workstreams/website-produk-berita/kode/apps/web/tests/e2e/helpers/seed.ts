import type { Payload } from 'payload'
import type { Paket } from '@/payload-types'
import { bersihkan, buatUser } from '../../helpers/payload'

export async function seedE2E(payload: Payload): Promise<{ paket: Paket[] }> {
  await bersihkan(payload)
  await buatUser(payload, { role: 'admin' })
  const paket: Paket[] = []
  for (const [urutan, p] of [
    { nama: 'Paket Mulai', hargaMulai: 1500000, fitur: ['Satu halaman', 'Desain responsif'] },
    { nama: 'Paket Bisnis', hargaMulai: 4500000, fitur: ['Lima halaman', 'Formulir kontak'] },
  ].entries()) {
    paket.push(
      await payload.create({
        collection: 'paket',
        data: { nama: p.nama, hargaMulai: p.hargaMulai, fitur: p.fitur.map((teks) => ({ teks })), urutan },
        overrideAccess: true,
      }),
    )
  }
  return { paket }
}
