import { FormDaftar } from '@/components/situs/FormDaftar'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Daftar Kontributor | Biinzz' }

export default function Daftar() {
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Daftar Kontributor</h1>
      <p className="mt-2 text-slate-600">
        Daftar sebagai penulis berita atau developer game. Akun baru perlu disetujui admin sebelum bisa masuk ke panel.
      </p>
      <FormDaftar siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? process.env.TURNSTILE_SITE_KEY ?? ''} />
    </div>
  )
}
