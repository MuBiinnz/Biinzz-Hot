import type { Tingkat } from '@/lib/tingkatPerangkat'

export type JenisGagal = 'webgpu' | 'webgl' | 'model'

export type PropsAdegan = {
  tingkat: Exclude<Tingkat, 'ringan'>
  modelUrl: string | null
  /** false saat tab tersembunyi atau showcase di luar layar: render berhenti. */
  aktif: boolean
  /** webgpu: renderer WebGPU gagal (coba WebGL); webgl: konteks hilang/gagal; model: GLB gagal dimuat. */
  onGagal: (jenis: JenisGagal) => void
  onSiap: () => void
}
