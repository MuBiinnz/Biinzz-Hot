import { useId, type ComponentPropsWithoutRef, type ReactNode } from 'react'

import { kelas } from '@/lib/kelas'

interface PropsBidang {
  label: string
  petunjuk?: string
  galat?: string
  wajib?: boolean
  className?: string
}

/** Atribut a11y yang menghubungkan kontrol dengan petunjuk dan galatnya (R-39). */
function useBidang({ petunjuk, galat }: Pick<PropsBidang, 'petunjuk' | 'galat'>) {
  const id = useId()
  const idPetunjuk = petunjuk ? `${id}-petunjuk` : undefined
  const idGalat = galat ? `${id}-galat` : undefined
  return {
    id,
    idPetunjuk,
    idGalat,
    aria: {
      'aria-invalid': galat ? true : undefined,
      'aria-describedby': [idPetunjuk, idGalat].filter(Boolean).join(' ') || undefined,
    },
  }
}

function Bungkus({
  id,
  label,
  petunjuk,
  idPetunjuk,
  galat,
  idGalat,
  wajib,
  className,
  children,
}: PropsBidang & { id: string; idPetunjuk?: string; idGalat?: string; children: ReactNode }) {
  return (
    <div className={kelas('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="font-semibold">
        {label}
        {wajib && <span className="font-normal text-teks-redup"> (wajib)</span>}
      </label>
      {petunjuk && (
        <p id={idPetunjuk} className="text-sm text-teks-redup">
          {petunjuk}
        </p>
      )}
      {children}
      {galat && (
        <p id={idGalat} className="text-sm font-semibold text-bahaya">
          {galat}
        </p>
      )}
    </div>
  )
}

const kelasKontrol = (galat?: string) =>
  kelas(
    'rounded-sm border bg-permukaan px-3 text-base text-teks placeholder:text-teks-redup disabled:opacity-55',
    galat ? 'border-2 border-bahaya' : 'border-garis-kontrol',
  )

export function AreaTeks({
  label,
  petunjuk,
  galat,
  wajib,
  className,
  ...sisa
}: PropsBidang & Omit<ComponentPropsWithoutRef<'textarea'>, 'id' | 'required'>) {
  const b = useBidang({ petunjuk, galat })
  return (
    <Bungkus {...{ label, petunjuk, galat, wajib, className }} {...b}>
      <textarea
        {...sisa}
        {...b.aria}
        id={b.id}
        required={wajib}
        className={kelas(kelasKontrol(galat), 'min-h-36 py-2')}
      />
    </Bungkus>
  )
}

export function Pilihan({
  label,
  petunjuk,
  galat,
  wajib,
  className,
  pilihan,
  kosong = 'Pilih salah satu',
  ...sisa
}: PropsBidang &
  Omit<ComponentPropsWithoutRef<'select'>, 'id' | 'required'> & {
    pilihan: { value: string; label: string }[]
    /** Teks opsi kosong di awal. */
    kosong?: string
  }) {
  const b = useBidang({ petunjuk, galat })
  return (
    <Bungkus {...{ label, petunjuk, galat, wajib, className }} {...b}>
      <select
        {...sisa}
        {...b.aria}
        id={b.id}
        required={wajib}
        className={kelas(kelasKontrol(galat), 'min-h-11')}
      >
        <option value="">{kosong}</option>
        {pilihan.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </Bungkus>
  )
}

/** Kotak centang dengan label di samping; area klik setinggi minimal 44px. */
export function Centang({
  label,
  galat,
  wajib,
  className,
  children,
  ...sisa
}: Omit<PropsBidang, 'petunjuk'> &
  Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'type' | 'required'> & { children?: ReactNode }) {
  const b = useBidang({ galat })
  return (
    <div className={kelas('flex flex-col gap-1.5', className)}>
      <div className="flex items-start gap-3">
        <input
          {...sisa}
          {...b.aria}
          id={b.id}
          type="checkbox"
          required={wajib}
          className="mt-1 size-5 shrink-0 accent-[var(--warna-aksen)]"
        />
        <label htmlFor={b.id} className="min-h-11">
          {label}
          {children}
        </label>
      </div>
      {galat && (
        <p id={b.idGalat} className="text-sm font-semibold text-bahaya">
          {galat}
        </p>
      )}
    </div>
  )
}
