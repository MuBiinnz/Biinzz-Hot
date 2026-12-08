import { ambilFaq } from '@/lib/data'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'FAQ | Biinzz' }

export default async function Faq() {
  const faq = await ambilFaq()
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Pertanyaan Umum</h1>
      {faq.length === 0 ? (
        <p className="text-slate-600">Belum ada pertanyaan.</p>
      ) : (
        <ul className="space-y-4">
          {faq.map((f) => (
            <li key={f.id} className="space-y-1">
              <h2 className="font-semibold">{f.pertanyaan}</h2>
              <p className="whitespace-pre-line text-slate-700">{f.jawaban}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
