import Link from 'next/link'
import type { ComponentProps } from 'react'

type Varian = 'gamer' | 'bisnis' | 'netral'

const WARNA: Record<Varian, string> = {
  gamer: 'bg-gamer text-latar',
  bisnis: 'bg-bisnis text-latar',
  netral: 'border border-garis bg-permukaan text-teks',
}

export function Tombol({
  varian = 'netral',
  className = '',
  ...props
}: { varian?: Varian } & ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-2.5 font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks ${WARNA[varian]} ${className}`}
    />
  )
}
