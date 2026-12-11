'use client'

import { useState } from 'react'

export function DemoGame({ url, judul }: { url: string; judul: string }) {
  const [aktif, setAktif] = useState(false)
  if (!aktif) {
    return (
      <button
        type="button"
        onClick={() => setAktif(true)}
        className="min-h-11 rounded border border-kontrol px-4 py-2 font-medium hover:bg-permukaan"
      >
        Main demo
      </button>
    )
  }
  return (
    <iframe
      src={url}
      title={`Demo ${judul}`}
      sandbox="allow-scripts allow-same-origin allow-pointer-lock"
      allow="fullscreen"
      className="aspect-video w-full rounded border border-garis"
    />
  )
}
