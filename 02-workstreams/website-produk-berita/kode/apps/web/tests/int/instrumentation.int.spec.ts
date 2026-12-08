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

  it('produksi tanpa env wajib: log menyebut variabel dan proses keluar dengan kode 1', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', '')
    vi.stubEnv('SITE_URL', '')
    vi.stubEnv('DATABASE_URI', 'postgresql://x:y@127.0.0.1:1/z')
    const keluar = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    const galat = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { register } = await import('@/instrumentation')
    await register()
    expect(keluar).toHaveBeenCalledWith(1)
    expect(galat.mock.calls.flat().join(' ')).toContain('SITE_URL')
  })
})
