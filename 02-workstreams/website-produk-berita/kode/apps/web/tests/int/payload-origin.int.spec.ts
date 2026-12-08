// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('payload.config origin produksi', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('serverURL, csrf, cors memakai origin ternormalisasi dari SITE_URL', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('SITE_URL', 'https://Contoh.Example:443/')
    vi.stubEnv('DATABASE_URI', 'postgresql://x:y@127.0.0.1:1/z')
    vi.stubEnv('PAYLOAD_SECRET', 's')
    const { default: konfig } = await import('@/payload.config')
    const c = await konfig
    expect(c.serverURL).toBe('https://contoh.example')
    expect(c.csrf).toContain('https://contoh.example')
    expect(c.csrf).not.toContain('https://Contoh.Example:443/')
    expect(c.cors).toContain('https://contoh.example')
  })
})
