import Image from 'next/image'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Media, Produk } from '@/payload-types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Jasa Web | Biinzz' }

export default async function JasaWeb() {
  const payload = await getPayload({ config })
  const { docs: paket } = await payload.find({
    collection: 'paket',
    sort: 'urutan',
    limit: 50,
    depth: 2,
    overrideAccess: false,
  })

  return (
    <div>
      <h1 className="text-3xl font-bold">Jasa Pembuatan Website</h1>
      <p className="mt-2 text-teks-2">Pilih paket, isi brief singkat, lalu lanjut ngobrol lewat WhatsApp.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {paket.map((p) => {
          const contoh = (p.contohHasil ?? []).filter((x): x is Produk => typeof x === 'object')
          return (
            <section key={p.id} className="flex flex-col rounded-xl border border-garis bg-permukaan p-6">
              <h2 className="text-xl font-semibold">{p.nama}</h2>
              <p className="mt-1 text-lg">Mulai dari Rp{p.hargaMulai.toLocaleString('id-ID')}</p>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">
                {(p.fitur ?? []).map((f) => (
                  <li key={f.id}>{f.teks}</li>
                ))}
              </ul>
              {contoh.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium">Contoh hasil</h3>
                  <ul className="mt-2 flex flex-wrap gap-3">
                    {contoh.map((c) => {
                      const sampul = typeof c.sampul === 'object' ? (c.sampul as Media) : null
                      const src = sampul?.thumbnailURL ?? sampul?.url
                      return (
                        <li key={c.id} className="w-24 text-xs">
                          {src && (
                            <Image src={src} alt={c.nama} width={96} height={64} className="h-16 w-24 rounded object-cover" />
                          )}
                          <span>{c.nama}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
              <Link
                href={`/jasa-web/brief?paket=${p.id}`}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded bg-bisnis px-4 py-2 text-center font-medium text-latar hover:opacity-90"
              >
                Pilih paket
              </Link>
            </section>
          )
        })}
      </div>
    </div>
  )
}
