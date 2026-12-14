import { describe, expect, it } from 'vitest'

import { resolveRequestId } from './request-id'

describe('resolveRequestId', () => {
  it('memakai ID masuk yang formatnya aman', () => {
    expect(resolveRequestId('abc-123_XYZ.9876')).toBe('abc-123_XYZ.9876')
  })

  it('membuat UUID baru bila tidak ada ID', () => {
    expect(resolveRequestId(null)).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('menolak ID berisi karakter berbahaya (cegah log injection)', () => {
    const hasil = resolveRequestId('abc\n{"level":"error"}')
    expect(hasil).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('menolak ID terlalu pendek atau terlalu panjang', () => {
    expect(resolveRequestId('abc')).toMatch(/^[0-9a-f-]{36}$/)
    expect(resolveRequestId('a'.repeat(200))).toMatch(/^[0-9a-f-]{36}$/)
  })
})
