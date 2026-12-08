import { describe, expect, it } from 'vitest'
import { adalahUrlDemo, adalahUrlYoutube, idYoutube } from '@/lib/validasi'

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
    'https://www.youtube.com/watch?v=x%22%3E%3Cscript%3E',
    'https://www.youtube.com/watch?v=a?autoplay=1',
    'https://www.youtube.com/watch?v=a%23b',
    'https://youtu.be/a%22b',
    'https://www.youtube.com/shorts/a%22b',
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
  it.each([
    'https://www.youtube.com/watch?v=x%22%3E%3Cscript%3E',
    'https://www.youtube.com/watch?v=a?autoplay=1',
    'https://www.youtube.com/watch?v=a%23b',
    'https://youtu.be/a%22b',
    'https://www.youtube.com/shorts/a%22b',
  ])('null untuk id tidak aman %s', (url) => expect(idYoutube(url)).toBeNull())
  it('null bila bukan YouTube', () => expect(idYoutube('https://vimeo.com/1')).toBeNull())
})

describe('adalahUrlDemo', () => {
  const asal = 'https://demo.example.test'
  it('menerima URL di origin yang sama', () => {
    expect(adalahUrlDemo('https://demo.example.test/game/', asal)).toBe(true)
  })
  it.each([
    'https://demo.example.test.evil.com/x',
    'https://demo.example.test@evil.com/',
    'http://demo.example.test/x',
    'bukan url',
  ])('menolak %s', (url) => {
    expect(adalahUrlDemo(url, asal)).toBe(false)
  })
  it('menolak bila asal tidak diatur atau tidak valid', () => {
    expect(adalahUrlDemo('https://demo.example.test/', undefined)).toBe(false)
    expect(adalahUrlDemo('https://demo.example.test/', 'rusak')).toBe(false)
  })
})
