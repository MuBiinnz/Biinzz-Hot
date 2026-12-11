'use client'

import { useEffect } from 'react'

/**
 * Smooth scroll (Lenis) dan animasi masuk (GSAP ScrollTrigger) untuk beranda.
 * Tidak merender apa pun. Library dimuat lewat import() dinamis, dan hanya bila
 * pengguna tidak meminta reduced-motion. Konten sudah terlihat penuh di HTML server;
 * elemen yang sudah ada di layar saat mount tidak disentuh.
 */
export function GerakBeranda() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let bersihkan: (() => void) | null = null
    let batal = false
    let memuat = false

    const mulai = async () => {
      if (memuat || bersihkan) return
      memuat = true
      try {
        const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
          import('lenis'),
        ])
        if (batal || mq.matches) return
        gsap.registerPlugin(ScrollTrigger)

        const lenis = new Lenis()
        lenis.on('scroll', ScrollTrigger.update)
        const ketuk = (t: number) => lenis.raf(t * 1000)
        gsap.ticker.add(ketuk)
        gsap.ticker.lagSmoothing(0)

        const ctx = gsap.context(() => {
          const tinggiLayar = window.innerHeight
          document.querySelectorAll<HTMLElement>('[data-gerak]').forEach((el) => {
            if (el.getBoundingClientRect().top < tinggiLayar) return
            gsap.from(el, {
              opacity: 0,
              y: 24,
              duration: 0.6,
              ease: 'power2.out',
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            })
          })
        })

        bersihkan = () => {
          ctx.revert()
          ScrollTrigger.getAll().forEach((t) => t.kill())
          gsap.ticker.remove(ketuk)
          gsap.ticker.lagSmoothing(500, 33)
          lenis.destroy()
        }
      } catch {
        // Gagal memuat animasi: halaman tetap utuh tanpa gerak.
      } finally {
        memuat = false
      }
    }

    const lepas = () => {
      bersihkan?.()
      bersihkan = null
    }
    const saatBerubah = () => (mq.matches ? lepas() : void mulai())

    if (!mq.matches) void mulai()
    mq.addEventListener('change', saatBerubah)
    return () => {
      batal = true
      mq.removeEventListener('change', saatBerubah)
      lepas()
    }
  }, [])

  return null
}
