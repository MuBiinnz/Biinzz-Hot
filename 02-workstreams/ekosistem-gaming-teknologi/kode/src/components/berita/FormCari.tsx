import { Masukan } from '@/components/ui/Masukan'
import { Tombol } from '@/components/ui/Tombol'
import { PANJANG_MAKS_KUERI } from '@/domain/editorial/cari'

/** Form pencarian GET: hasil punya URL sendiri, bisa dibagikan, dan jalan tanpa JavaScript. */
export function FormCari({ kueri }: { kueri?: string | null }) {
  return (
    <form action="/cari" method="get" role="search" className="mt-8 flex max-w-2xl items-end gap-3">
      <Masukan
        label="Kata kunci"
        name="q"
        type="search"
        defaultValue={kueri ?? ''}
        maxLength={PANJANG_MAKS_KUERI}
        className="flex-1"
      />
      <Tombol type="submit">Cari</Tombol>
    </form>
  )
}
