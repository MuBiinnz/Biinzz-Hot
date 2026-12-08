// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { tautanAman } from '@/lib/tautanAman'

describe('tautanAman', () => {
  it.each([
    'https://a.example/x?y=1',
    'http://a.example',
    'mailto:a@b.example',
    '/berita/x',
    '#bagian',
    'HTTPS://A.EXAMPLE',
  ])('meloloskan %s', (u) => {
    expect(tautanAman(u)).toBe(u)
  })

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>1</script>',
    'vbscript:x',
    'file:///etc/passwd',
    '//evil.example/x',
    '/\\evil.example',
    'contoh.example/x',
    '',
    undefined,
    null,
  ])('menolak %s', (u) => {
    expect(tautanAman(u as string | undefined)).toBeUndefined()
  })
})
