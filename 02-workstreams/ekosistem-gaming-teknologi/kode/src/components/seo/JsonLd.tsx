import { jsonLdAman } from '@/lib/seo'

/** Structured data untuk mesin pencari. Isi di-escape oleh `jsonLdAman`. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdAman(data) }} />
  )
}
