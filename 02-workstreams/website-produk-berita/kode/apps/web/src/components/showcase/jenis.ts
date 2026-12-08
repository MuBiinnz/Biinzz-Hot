import type { Tingkat } from '@/lib/tingkatPerangkat'

export type PropsAdegan = {
  tingkat: Exclude<Tingkat, 'ringan'>
  modelUrl: string | null
  /** false saat tab tersembunyi atau showcase di luar layar: render berhenti. */
  aktif: boolean
  onGagal: (jenis: 'webgpu' | 'webgl') => void
  onSiap: () => void
}
