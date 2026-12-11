import { FormKontak } from '@/components/situs/FormKontak'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kontak | Biinzz' }

export default function Kontak() {
  const wa = process.env.WA_ADMIN ?? ''
  if (!wa) {
    return (
      <div className="max-w-xl">
        <h1 className="text-3xl font-bold">Kontak</h1>
        <p className="mt-2 text-teks-2">Kontak WhatsApp belum tersedia. Silakan coba lagi nanti.</p>
      </div>
    )
  }
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Kontak</h1>
      <p className="mt-2 text-teks-2">Pertanyaan soal jasa website, game, atau berita? Hubungi admin lewat WhatsApp.</p>
      <a
        href={`https://wa.me/${wa}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex min-h-11 items-center rounded bg-gamer px-4 py-2 font-medium text-latar hover:opacity-90"
      >
        Chat WhatsApp
      </a>
      <h2 className="mt-8 text-xl font-bold">Atau tulis pesan di sini</h2>
      <FormKontak wa={wa} />
    </div>
  )
}
