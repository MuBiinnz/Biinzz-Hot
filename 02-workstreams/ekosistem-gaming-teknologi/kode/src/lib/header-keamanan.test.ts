import { describe, expect, it } from 'vitest'

import { aturanHeaderKeamanan, buatCsp } from './header-keamanan'

describe('CSP', () => {
  it('umum: tanpa eval dan tanpa CDN; frame/objek/base/form dikunci', () => {
    const csp = buatCsp()
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toContain('cdn.jsdelivr.net')
    for (const d of [
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ]) {
      expect(csp).toContain(d)
    }
  })

  it('admin: CDN Monaco dan worker blob, tetap tanpa eval di production', () => {
    const csp = buatCsp({ admin: true })
    expect(csp).toMatch(/script-src [^;]*https:\/\/cdn\.jsdelivr\.net/)
    expect(csp).toContain("worker-src 'self' blob:")
    expect(csp).not.toContain('unsafe-eval')
  })

  it("dev menambah 'unsafe-eval'", () => {
    expect(buatCsp({ dev: true })).toContain("'unsafe-eval'")
  })

  it('aturan admin diletakkan terakhir agar menimpa CSP umum', () => {
    const aturan = aturanHeaderKeamanan(false)
    expect(aturan.at(-1)?.source).toBe('/admin/:path*')
    expect(aturan[0].headers.some((h) => h.key === 'Content-Security-Policy-Report-Only')).toBe(
      false,
    )
  })
})
