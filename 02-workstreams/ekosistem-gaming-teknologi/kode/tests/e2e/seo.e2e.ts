import { expect, test } from '@playwright/test'

import { siapkanData } from './data'

let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test('header keamanan terpasang dan X-Powered-By tidak bocor', async ({ request }) => {
  const res = await request.get('/')
  const h = res.headers()
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(h['strict-transport-security']).toContain('max-age=')
  expect(h['content-security-policy-report-only']).toContain("frame-ancestors 'none'")
  expect(h['x-powered-by']).toBeUndefined()
})

test('robots.txt menutup admin/api dan menunjuk sitemap', async ({ request }) => {
  const teks = await (await request.get('/robots.txt')).text()
  expect(teks).toContain('Disallow: /admin')
  expect(teks).toContain('Disallow: /api/')
  expect(teks).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/)
})

test('beranda: canonical, OG, dan JSON-LD Organization', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /^https?:\/\/[^/]+\/?$/,
  )
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', /.+/)
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(ld['@graph'][0]['@type']).toBe('Organization')
})

test('judul halaman unik per halaman', async ({ page }) => {
  const judul = new Set<string>()
  for (const url of ['/', '/berita', '/layanan', '/portofolio', '/kontak', '/pasang-iklan']) {
    await page.goto(url)
    judul.add(await page.title())
  }
  expect(judul.size).toBe(6)
})

test.describe('dengan data', () => {
  test.beforeEach(() => test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.'))

  test('detail artikel: canonical, OG artikel, JSON-LD NewsArticle', async ({ page }) => {
    await page.goto('/berita/e2e-artikel-terbit')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/berita\/e2e-artikel-terbit$/,
    )
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'E2E artikel terbit',
    )
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
    expect(ld).toMatchObject({ '@type': 'NewsArticle', headline: 'E2E artikel terbit' })
  })

  test('sitemap hanya berisi URL publik', async ({ request }) => {
    const res = await request.get('/sitemap.xml')
    expect(res.status()).toBe(200)
    const xml = await res.text()
    expect(xml).toContain('/berita/e2e-artikel-terbit</loc>')
    expect(xml).toContain('/tentang</loc>')
    expect(xml).not.toContain('e2e-artikel-draft')
    expect(xml).not.toContain('/kebijakan-privasi</loc>')
  })
})
