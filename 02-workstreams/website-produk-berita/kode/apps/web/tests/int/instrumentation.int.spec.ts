import { afterEach, describe, expect, it, vi } from 'vitest'

describe('instrumentation.register', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('tidak menjalankan apa pun di luar produksi', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    vi.stubEnv('NODE_ENV', 'test')
    const keluar = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    const { register } = await import('@/instrumentation')
    await register()
    expect(keluar).not.toHaveBeenCalled()
  })

  it('dilewati saat fase build produksi', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', 'phase-production-build')
    vi.stubEnv('DATABASE_URI', 'postgresql://x:y@127.0.0.1:1/z')
    const keluar = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    const { register } = await import('@/instrumentation')
    await register()
    expect(keluar).not.toHaveBeenCalled()
  })
})
