import { useId, type ComponentPropsWithoutRef } from 'react'

import { kelas } from '@/lib/kelas'

interface Props extends Omit<ComponentPropsWithoutRef<'input'>, 'id'> {
  label: string
  name: string
  petunjuk?: string
  galat?: string
}

/** Field dengan label terlihat, petunjuk, dan pesan galat yang terhubung ke input (R-39). */
export function Masukan({ label, petunjuk, galat, required, className, ...sisa }: Props) {
  const id = useId()
  const idPetunjuk = petunjuk ? `${id}-petunjuk` : undefined
  const idGalat = galat ? `${id}-galat` : undefined
  const terhubung = [idPetunjuk, idGalat].filter(Boolean).join(' ') || undefined

  return (
    <div className={kelas('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="font-semibold">
        {label}
        {required && <span className="text-teks-redup font-normal"> (wajib)</span>}
      </label>
      {petunjuk && (
        <p id={idPetunjuk} className="text-sm text-teks-redup">
          {petunjuk}
        </p>
      )}
      <input
        {...sisa}
        id={id}
        required={required}
        aria-invalid={galat ? true : undefined}
        aria-describedby={terhubung}
        className={kelas(
          'min-h-11 rounded-sm border bg-permukaan px-3 text-base text-teks placeholder:text-teks-redup disabled:opacity-55',
          galat ? 'border-2 border-bahaya' : 'border-garis-kontrol',
        )}
      />
      {galat && (
        <p id={idGalat} className="text-sm font-semibold text-bahaya">
          {galat}
        </p>
      )}
    </div>
  )
}
