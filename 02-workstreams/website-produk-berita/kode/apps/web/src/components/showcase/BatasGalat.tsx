'use client'

import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; onGagal: (galat: unknown) => void }

/** Menangkap error render adegan 3D. Fallback kosong: poster di bawahnya tetap terlihat. */
export class BatasGalat extends Component<Props, { gagal: boolean }> {
  state = { gagal: false }

  static getDerivedStateFromError() {
    return { gagal: true }
  }

  componentDidCatch(galat: unknown) {
    this.props.onGagal(galat)
  }

  render() {
    return this.state.gagal ? null : this.props.children
  }
}
