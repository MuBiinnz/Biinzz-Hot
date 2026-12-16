'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/** Impresi = ≥50% area slot terlihat selama ≥1 detik (TDD §6.4). Dikirim sekali per tayang. */
const AMBANG = 0.5
const DURASI_MS = 1000

function kirim(token: string) {
  const body = JSON.stringify({ token })
  if (navigator.sendBeacon?.('/api/iklan/event', body)) return
  void fetch('/api/iklan/event', { method: 'POST', body, keepalive: true }).catch(() => {})
}

export function PemantauIklan({ token, children }: { token: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    let timer: ReturnType<typeof setTimeout> | undefined
    let terkirim = false
    const pengamat = new IntersectionObserver(
      ([entri]) => {
        if (terkirim) return
        if (entri.isIntersecting && entri.intersectionRatio >= AMBANG) {
          timer ??= setTimeout(() => {
            terkirim = true
            kirim(token)
            pengamat.disconnect()
          }, DURASI_MS)
        } else if (timer) {
          clearTimeout(timer)
          timer = undefined
        }
      },
      { threshold: [0, AMBANG, 1] },
    )
    pengamat.observe(el)
    return () => {
      if (timer) clearTimeout(timer)
      pengamat.disconnect()
    }
  }, [token])

  return <div ref={ref}>{children}</div>
}
