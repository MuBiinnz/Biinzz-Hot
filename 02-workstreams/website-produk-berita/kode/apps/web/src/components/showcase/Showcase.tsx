'use client'

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { bacaKemampuan, tentukanTingkat, type Tingkat } from '@/lib/tingkatPerangkat'
import { BatasGalat } from './BatasGalat'
import type { JenisGagal, PropsAdegan } from './jenis'

type Props = {
  modelUrl: string | null
  poster: ReactNode
  /** Label aksesibel untuk model 3D asli; adegan prosedural (tanpa model) dianggap dekoratif. */
  label: string
  /** Redupkan poster saat adegan siap (dipakai bila poster berupa gambar, bukan latar). */
  redupkanPoster?: boolean
}

type JendelaIdle = Window & {
  requestIdleCallback?: (cb: () => void, opsi?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

/**
 * Poster dirender dulu (server-friendly). Setelah browser idle, tingkat perangkat dideteksi;
 * kode 3D hanya dimuat lewat import() bila tingkatnya bukan `ringan`.
 */
export function Showcase({ modelUrl, poster, label, redupkanPoster = false }: Props) {
  const wadahRef = useRef<HTMLDivElement>(null)
  const [tingkat, setTingkat] = useState<Tingkat | null>(null)
  const tingkatRef = useRef<Tingkat | null>(null)
  const [Adegan, setAdegan] = useState<ComponentType<PropsAdegan> | null>(null)
  const [gagal, setGagal] = useState(false)
  const [siap, setSiap] = useState(false)
  const [tabTerlihat, setTabTerlihat] = useState(true)
  const [diLayar, setDiLayar] = useState(true)

  const gantiTingkat = useCallback((t: Tingkat) => {
    tingkatRef.current = t
    setTingkat(t)
  }, [])

  useEffect(() => {
    let batal = false
    const mulai = async () => {
      try {
        const t = tentukanTingkat(await bacaKemampuan())
        if (batal) return
        gantiTingkat(t)
        if (t === 'ringan') return
        const modul = await import('./Adegan3D')
        if (!batal) setAdegan(() => modul.Adegan3D)
      } catch {
        if (!batal) setGagal(true)
      }
    }
    const w = window as JendelaIdle
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => void mulai(), { timeout: 3000 })
      return () => {
        batal = true
        w.cancelIdleCallback?.(id)
      }
    }
    const id = window.setTimeout(() => void mulai(), 1000)
    return () => {
      batal = true
      window.clearTimeout(id)
    }
  }, [gantiTingkat])

  useEffect(() => {
    const perbarui = () => setTabTerlihat(document.visibilityState === 'visible')
    perbarui()
    document.addEventListener('visibilitychange', perbarui)
    const el = wadahRef.current
    const pengamat =
      el && 'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => setDiLayar(e.isIntersecting))
        : null
    if (el) pengamat?.observe(el)
    return () => {
      document.removeEventListener('visibilitychange', perbarui)
      pengamat?.disconnect()
    }
  }, [])

  // Reduced-motion yang dinyalakan di tengah sesi: lepas adegan, kembali ke poster.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ubah = () => {
      if (mq.matches) gantiTingkat('ringan')
    }
    mq.addEventListener('change', ubah)
    return () => mq.removeEventListener('change', ubah)
  }, [gantiTingkat])

  // Renderer WebGPU gagal -> coba ulang dengan WebGL. Selain itu (termasuk GLB gagal dimuat), kembali ke poster.
  const tanganiGagal = useCallback(
    (jenis: JenisGagal) => {
      setSiap(false)
      if (jenis === 'webgpu' && tingkatRef.current === 'penuh') gantiTingkat('standar')
      else setGagal(true)
    },
    [gantiTingkat],
  )
  const galatRender = useCallback(
    () => tanganiGagal(tingkatRef.current === 'penuh' ? 'webgpu' : 'webgl'),
    [tanganiGagal],
  )

  const tingkatAdegan = Adegan && tingkat && tingkat !== 'ringan' && !gagal ? tingkat : null

  return (
    <div
      ref={wadahRef}
      data-tingkat={tingkat ?? 'menunggu'}
      data-gagal={gagal ? '' : undefined}
      className="absolute inset-0"
    >
      <div
        data-poster
        className={`absolute inset-0 transition-opacity duration-700 ${redupkanPoster && siap && tingkatAdegan ? 'opacity-25' : ''}`}
      >
        {poster}
      </div>
      {Adegan && tingkatAdegan ? (
        <div
          {...(modelUrl ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
          className="pointer-events-none absolute inset-0"
        >
          <BatasGalat key={tingkatAdegan} onGagal={galatRender}>
            <Adegan
              tingkat={tingkatAdegan}
              modelUrl={modelUrl}
              aktif={tabTerlihat && diLayar}
              onGagal={tanganiGagal}
              onSiap={() => setSiap(true)}
            />
          </BatasGalat>
        </div>
      ) : null}
    </div>
  )
}
