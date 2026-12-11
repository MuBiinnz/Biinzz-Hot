// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { tentukanTingkat, type Kemampuan } from '@/lib/tingkatPerangkat'

const dasar: Kemampuan = {
  reducedMotion: false,
  saveData: false,
  memoriGB: 8,
  jumlahCpu: 8,
  adaWebGPU: false,
  adaWebGL: true,
}
const k = (ubah: Partial<Kemampuan>): Kemampuan => ({ ...dasar, ...ubah })

describe('tentukanTingkat', () => {
  it.each<[string, Partial<Kemampuan>]>([
    ['reduced-motion', { reducedMotion: true }],
    ['save-data', { saveData: true }],
    ['tanpa WebGL', { adaWebGL: false }],
    ['memori < 4', { memoriGB: 2 }],
    ['cpu < 4', { jumlahCpu: 2 }],
  ])('pemicu ringan: %s', (_, ubah) => {
    expect(tentukanTingkat(k(ubah))).toBe('ringan')
  })

  it('memoriGB 2 -> ringan', () => {
    expect(tentukanTingkat(k({ memoriGB: 2, adaWebGPU: true }))).toBe('ringan')
  })

  it('memori null + cpu 8 + WebGL tanpa WebGPU -> standar', () => {
    expect(tentukanTingkat(k({ memoriGB: null, jumlahCpu: 8, adaWebGPU: false }))).toBe('standar')
  })

  it('WebGPU + memori 8 -> penuh', () => {
    expect(tentukanTingkat(k({ adaWebGPU: true, memoriGB: 8 }))).toBe('penuh')
  })

  it('WebGPU + memori 4 -> standar', () => {
    expect(tentukanTingkat(k({ adaWebGPU: true, memoriGB: 4 }))).toBe('standar')
  })

  it('WebGPU + memori null -> standar', () => {
    expect(tentukanTingkat(k({ adaWebGPU: true, memoriGB: null }))).toBe('standar')
  })

  it('reduced-motion mengalahkan WebGPU', () => {
    expect(tentukanTingkat(k({ reducedMotion: true, adaWebGPU: true, memoriGB: 16 }))).toBe('ringan')
  })

  it('cpu null tidak memicu ringan', () => {
    expect(tentukanTingkat(k({ jumlahCpu: null }))).toBe('standar')
  })
})
