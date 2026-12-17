import { expect, test, type Page } from '@playwright/test'

import { masuk, SLUG, siapkanData } from './data'

// QA-03: kontrol keamanan TDD §9 yang hanya terlihat lewat HTTP sungguhan.
let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

/** IP uji unik per project dan run, agar batas per IP tidak saling memengaruhi. */
function ipUji(info: { project: { name: string } }, n: number) {
  const proj = info.project.name === 'mobile' ? 2 : 1
  return `198.51.${proj * 100 + n}.${Math.floor(Math.random() * 250) + 1}`
}

test('CSP di-enforce; izin CDN editor hanya untuk /admin', async ({ request }) => {
  const umum = (await request.get('/')).headers()
  expect(umum['content-security-policy-report-only']).toBeUndefined()
  const csp = umum['content-security-policy']
  expect(csp).toContain("frame-ancestors 'none'")
  expect(csp).toContain("object-src 'none'")
  expect(csp).not.toContain('cdn.jsdelivr.net')

  const admin = (await request.get('/admin/login')).headers()['content-security-policy']
  expect(admin).toContain('https://cdn.jsdelivr.net')
  expect(admin).toContain("frame-ancestors 'none'")
})

async function tanpaPelanggaranCsp(page: Page, url: string) {
  const pelanggaran: string[] = []
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) pelanggaran.push(m.text())
  })
  // Eval yang ditangkap try/catch (mis. uji JIT zod) tidak muncul di konsol,
  // jadi rekam juga event `securitypolicyviolation` dari dokumen.
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] }
    w.__csp = []
    document.addEventListener('securitypolicyviolation', (e) =>
      w.__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}`),
    )
  })
  const res = await page.goto(url)
  expect(res?.ok(), url).toBe(true)
  await page.waitForLoadState('networkidle')
  pelanggaran.push(...(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)))
  expect(pelanggaran, url).toEqual([])
}

test('halaman utama dan admin berjalan tanpa pelanggaran CSP', async ({ page }) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  for (const url of ['/', `/berita/${SLUG.terbit}`, '/kontak', '/cari?q=e2e', '/admin/login']) {
    await tanpaPelanggaranCsp(page, url)
  }
})

test('login gagal tercatat di Log audit tanpa email/IP mentah', async ({ request }, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const ip = ipUji(info, 1)
  const gagal = await request.post('/api/users/login', {
    headers: { 'X-Forwarded-For': ip },
    data: { email: 'e2e@biinzzhot.test', password: 'sandi-salah-sekali' },
  })
  expect(gagal.status()).toBe(401)

  const headers = { Authorization: `JWT ${token}` }
  const saya = (await (await request.get('/api/users/me', { headers })).json()).user
  const log = await request.get(
    `/api/audit-logs?where[action][equals]=users.login_gagal&where[entityId][equals]=${saya.id}&sort=-createdAt&limit=1`,
    { headers },
  )
  const [baris] = (await log.json()).docs
  expect(baris.meta.alasan).toBe('kredensial_salah')
  expect(baris.meta.ip).toMatch(/^[0-9a-f]{16}$/)
  expect(JSON.stringify(baris)).not.toContain(ip)
  expect(JSON.stringify(baris.meta)).not.toContain('e2e@biinzzhot.test')
})

test('10 login gagal dari satu IP → IP itu diblokir 15 menit, IP lain tidak', async ({
  request,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const ip = ipUji(info, 2)
  const coba = (alamat: string, password: string, email = 'tidak-ada@biinzzhot.test') =>
    request.post('/api/users/login', {
      headers: { 'X-Forwarded-For': alamat },
      data: { email, password },
    })

  for (let i = 0; i < 10; i++) expect((await coba(ip, `salah-${i}`)).status()).toBe(401)
  const diblokir = await coba(ip, 'salah-lagi')
  expect(diblokir.status()).toBe(429)
  expect(JSON.stringify(await diblokir.json())).toContain('Terlalu banyak percobaan')

  // Sandi benar pun ditolak dari IP yang diblokir; IP lain tetap bisa masuk.
  const sandi = process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai'
  expect((await coba(ip, sandi, 'e2e@biinzzhot.test')).status()).toBe(429)
  expect((await coba(ipUji(info, 3), sandi, 'e2e@biinzzhot.test')).status()).toBe(200)
})

test('CSRF: cookie sesi ditolak bila Origin bukan situs sendiri', async ({ request, baseURL }) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const cookie = `payload-token=${token}`
  const asing = await request.get('/api/users/me', {
    headers: { Cookie: cookie, Origin: 'https://situs-jahat.example' },
  })
  expect((await asing.json()).user).toBeNull()

  const sendiri = await request.get('/api/users/me', {
    headers: { Cookie: cookie, Origin: new URL(baseURL!).origin },
  })
  expect((await sendiri.json()).user?.email).toBe('e2e@biinzzhot.test')
})
