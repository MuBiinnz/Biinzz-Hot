import { expect, test } from '@playwright/test'

import { masuk, siapkanData } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// EDT-06: admin membuat akun → tautan undangan → kontributor mengatur sandi sendiri → bisa login.
test('undangan kontributor: tautan set-password lalu login', async ({ page, request }, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const headers = { Authorization: `JWT ${token}` }
  const email = `undangan-${info.project.name}-${Date.now()}@biinzzhot.test`
  const buat = await request.post('/api/users', {
    headers,
    data: {
      name: 'Kontributor Undangan',
      email,
      password: `sementara-${Date.now()}-acak`,
      role: 'contributor',
    },
  })
  expect(buat.ok()).toBe(true)
  const id = (await buat.json()).doc.id

  const tanpaSesi = await request.post(`/api/users/${id}/undangan`)
  expect(tanpaSesi.status()).toBe(401)

  const undang = await request.post(`/api/users/${id}/undangan`, { headers })
  expect(undang.ok()).toBe(true)
  const { tautan, terkirim } = await undang.json()
  expect(terkirim).toBe(false)

  const sandi = 'sandi-pilihan-kontributor-123'
  await page.goto(new URL(tautan).pathname)
  // Form admin dirender di klien: tunggu hidrasi selesai agar isian tidak tertimpa.
  await page.waitForLoadState('networkidle')
  await page.getByLabel('New Password').fill(sandi)
  await page.getByLabel('Confirm Password').fill(sandi)
  await page.getByRole('button', { name: 'Reset Password' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/, { timeout: 20_000 })

  const login = await request.post('/api/users/login', { data: { email, password: sandi } })
  expect(login.ok()).toBe(true)

  // Kontributor tidak bisa membuat undangan untuk akun lain.
  const tokenKontributor = (await login.json()).token
  const tolak = await request.post(`/api/users/${id}/undangan`, {
    headers: { Authorization: `JWT ${tokenKontributor}` },
  })
  expect(tolak.status()).toBe(403)
})
