import type { Metadata } from 'next'
import React from 'react'

import './globals.css'

export const metadata: Metadata = {
  title: 'BiinzzHot',
  description: 'Berita gaming & teknologi, serta jasa pembuatan website dan aplikasi.',
}

export default function SitusLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
