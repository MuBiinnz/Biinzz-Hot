export type Tingkat = 'penuh' | 'standar' | 'ringan'

export type Kemampuan = {
  reducedMotion: boolean
  saveData: boolean
  memoriGB: number | null
  jumlahCpu: number | null
  adaWebGPU: boolean
  adaWebGL: boolean
}

export function tentukanTingkat(k: Kemampuan): Tingkat {
  if (k.reducedMotion || k.saveData || !k.adaWebGL) return 'ringan'
  if ((k.memoriGB !== null && k.memoriGB < 4) || (k.jumlahCpu !== null && k.jumlahCpu < 4)) return 'ringan'
  if (k.adaWebGPU && (k.memoriGB ?? 4) >= 8) return 'penuh'
  return 'standar'
}

type NavigatorLengkap = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
  gpu?: { requestAdapter(): Promise<unknown> }
}

function cekWebGL(): boolean {
  try {
    const kanvas = document.createElement('canvas')
    const ctx = kanvas.getContext('webgl2') ?? kanvas.getContext('webgl')
    if (!ctx) return false
    ctx.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

async function cekWebGPU(nav: NavigatorLengkap): Promise<boolean> {
  if (!nav.gpu) return false
  let pewaktu: ReturnType<typeof setTimeout> | undefined
  try {
    const batasWaktu = new Promise<null>((r) => {
      pewaktu = setTimeout(() => r(null), 1500)
    })
    return (await Promise.race([nav.gpu.requestAdapter(), batasWaktu])) != null
  } catch {
    return false
  } finally {
    clearTimeout(pewaktu)
  }
}

/** Hanya untuk browser. */
export async function bacaKemampuan(): Promise<Kemampuan> {
  const nav = navigator as NavigatorLengkap
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = nav.connection?.saveData === true
  const memoriGB = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null
  const jumlahCpu = nav.hardwareConcurrency > 0 ? nav.hardwareConcurrency : null
  // Tidak perlu menyentuh GPU kalau hasilnya pasti ringan.
  if (reducedMotion || saveData) {
    return { reducedMotion, saveData, memoriGB, jumlahCpu, adaWebGPU: false, adaWebGL: false }
  }
  const adaWebGL = cekWebGL()
  const adaWebGPU = adaWebGL ? await cekWebGPU(nav) : false
  return { reducedMotion, saveData, memoriGB, jumlahCpu, adaWebGPU, adaWebGL }
}
