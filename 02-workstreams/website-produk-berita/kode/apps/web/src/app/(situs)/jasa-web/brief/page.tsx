import { getPayload } from 'payload'
import config from '@/payload.config'
import { FormBrief } from '@/components/situs/FormBrief'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Brief Proyek | Biinzz' }

export default async function Brief({ searchParams }: { searchParams: Promise<{ paket?: string }> }) {
  const { paket: paketId } = await searchParams
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'paket',
    sort: 'urutan',
    limit: 50,
    depth: 0,
    overrideAccess: false,
  })

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Brief Proyek</h1>
      <p className="mt-2 text-slate-600">Ceritakan kebutuhanmu. Setelah dikirim, kamu diarahkan ke WhatsApp.</p>
      <FormBrief
        paket={docs.map((p) => ({ id: String(p.id), nama: p.nama }))}
        paketAwal={docs.some((p) => String(p.id) === paketId) ? paketId : undefined}
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? process.env.TURNSTILE_SITE_KEY ?? ''}
      />
    </div>
  )
}
