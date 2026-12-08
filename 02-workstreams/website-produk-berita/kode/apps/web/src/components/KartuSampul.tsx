import Image from 'next/image'
import Link from 'next/link'
import type { Media } from '@/payload-types'

type Props = {
  href: string
  judul: string
  sampul: Media | number | null | undefined
  label?: string
}

export function KartuSampul({ href, judul, sampul, label }: Props) {
  const gambar = typeof sampul === 'object' && sampul?.url ? sampul : null
  return (
    <Link href={href} className="group block overflow-hidden rounded-xl border border-garis bg-permukaan shadow-kartu focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teks hover:border-teks-2 motion-safe:transition-transform motion-safe:hover:-translate-y-1">
      <div className="relative aspect-video bg-latar">
        {gambar ? (
          <Image
            src={gambar.url!}
            alt={gambar.alt}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div aria-hidden="true" className="flex h-full items-center justify-center text-teks-2">
            Tanpa gambar
          </div>
        )}
      </div>
      <div className="p-3">
        {label ? <p className="text-xs text-teks-2">{label}</p> : null}
        <p className="font-semibold group-hover:underline">{judul}</p>
      </div>
    </Link>
  )
}
