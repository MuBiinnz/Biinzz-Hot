import { describe, expect, it } from 'vitest'
import { adalahUrlYoutube, idYoutube } from '@/lib/validasi'

describe('adalahUrlYoutube', () => {
  it.each([
    'https://youtu.be/abc123',
    'https://www.youtube.com/watch?v=abc123',
    'https://youtube.com/watch?v=abc123&t=5',
    'https://www.youtube.com/shorts/abc123',
  ])('menerima %s', (url) => expect(adalahUrlYoutube(url)).toBe(true))

  it.each([
    'https://vimeo.com/1',
    'https://youtube.com.evil.test/watch?v=abc123',
    'https://evil.test/?u=youtu.be/abc123',
    'https://www.youtube.com/watch',
    'http://youtu.be/abc123',
    'bukan url',
    '',
  ])('menolak %s', (url) => expect(adalahUrlYoutube(url)).toBe(false))
})

describe('idYoutube', () => {
  it('mengambil id dari tiga bentuk URL', () => {
    expect(idYoutube('https://youtu.be/abc123')).toBe('abc123')
    expect(idYoutube('https://www.youtube.com/watch?v=abc123&t=5')).toBe('abc123')
    expect(idYoutube('https://www.youtube.com/shorts/abc123')).toBe('abc123')
  })
  it('null bila bukan YouTube', () => expect(idYoutube('https://vimeo.com/1')).toBeNull())
})
