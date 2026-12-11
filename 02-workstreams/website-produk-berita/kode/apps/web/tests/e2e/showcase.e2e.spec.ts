import { expect, test, type Page } from '@playwright/test'
import { pantauSkrip as pantauSkripUmum } from './helpers/skrip'

// SwiftShader memberi WebGL perangkat lunak di Chromium headless (berlaku untuk file ini saja).
test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } })

function pantauGalat(page: Page) {
  const galat: string[] = []
  page.on('pageerror', (e) => galat.push(e.message))
  return galat
}

// Beri waktu untuk requestIdleCallback (fallback 1 dtk) dan import dinamis yang mungkin terjadi.
const tungguSetelahIdle = (page: Page) => page.waitForTimeout(2500)

const pantauSkrip = (page: Page) => pantauSkripUmum(page, 'WebGLRenderer')

test.describe('showcase 3D: tingkat ringan', () => {
  test('reduced-motion -> ringan, tanpa canvas, tanpa kode Three.js', async ({ page }) => {
    const hitungThree = pantauSkrip(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('#hero [data-tingkat="ringan"]')).toHaveCount(1, { timeout: 20000 })
    await tungguSetelahIdle(page)
    await expect(page.locator('#hero canvas')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: /Biinzz/ })).toBeVisible()
    expect(await hitungThree()).toBe(0)
  })

  test('Save-Data -> ringan', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) })
    })
    await page.goto('/')
    await expect(page.locator('#hero [data-tingkat="ringan"]')).toHaveCount(1, { timeout: 20000 })
    await tungguSetelahIdle(page)
    await expect(page.locator('#hero canvas')).toHaveCount(0)
  })

  test('memori perangkat 2 GB -> ringan', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 2 })
    })
    await page.goto('/')
    await expect(page.locator('#hero [data-tingkat="ringan"]')).toHaveCount(1, { timeout: 20000 })
    await tungguSetelahIdle(page)
    await expect(page.locator('#hero canvas')).toHaveCount(0)
  })
})

test.describe('showcase 3D: dengan WebGL', () => {
  test('bawaan -> bukan ringan, canvas muncul', async ({ page }) => {
    const galat = pantauGalat(page)
    const hitungThree = pantauSkrip(page)
    await page.goto('/')
    const adaWebGL = await page.evaluate(() => {
      const c = document.createElement('canvas')
      return !!(c.getContext('webgl2') ?? c.getContext('webgl'))
    })
    test.skip(!adaWebGL, 'Browser lingkungan ini tidak punya WebGL (SwiftShader tidak tersedia); tingkat pasti ringan.')
    const wadah = page.locator('#hero [data-tingkat]')
    await expect(wadah).not.toHaveAttribute('data-tingkat', 'menunggu', { timeout: 20000 })
    await expect(wadah).not.toHaveAttribute('data-tingkat', 'ringan')
    await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
    await page.waitForTimeout(3000)
    await expect(wadah).not.toHaveAttribute('data-gagal')
    await expect(page.locator('#hero canvas')).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1, name: /Biinzz/ })).toBeVisible()
    // Kontrol positif: pemeriksaan isi skrip memang menangkap kode Three.js bila dimuat.
    expect(await hitungThree()).toBeGreaterThan(0)
    expect(galat).toEqual([])
  })

  test('getContext melempar error setelah deteksi -> poster tetap, tanpa pageerror', async ({ page }) => {
    const galat = pantauGalat(page)
    await page.addInitScript(() => {
      const asli = HTMLCanvasElement.prototype.getContext
      // Kanvas deteksi tidak ditempel ke dokumen; kanvas adegan ditempel. Hanya kanvas adegan yang gagal.
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (this.isConnected) throw new Error('getContext sengaja digagalkan')
        return (asli as (...a: unknown[]) => unknown).apply(this, args)
      } as typeof asli
    })
    await page.goto('/')
    const wadah = page.locator('#hero [data-tingkat]')
    await expect(wadah).not.toHaveAttribute('data-tingkat', 'menunggu', { timeout: 20000 })
    await expect(wadah).toHaveAttribute('data-gagal', '', { timeout: 20000 })
    await expect(page.locator('#hero canvas')).toHaveCount(0)
    await expect(page.locator('#hero [data-poster]')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: /Biinzz/ })).toBeVisible()
    expect(galat).toEqual([])
  })
})

// WebGPU palsu: adapter ada (tingkat jadi penuh), tetapi requestDevice ditolak.
function webgpuPalsu(page: Page) {
  return page.addInitScript(() => {
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 8 })
    const adapter = {
      features: new Set<string>(),
      limits: {},
      info: {},
      requestDevice: async () => {
        throw new Error('requestDevice sengaja ditolak')
      },
    }
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      get: () => ({ requestAdapter: async () => adapter, getPreferredCanvasFormat: () => 'bgra8unorm' }),
    })
  })
}

test.describe('showcase 3D: WebGPU gagal inisialisasi', () => {
  test('requestDevice ditolak -> tetap ada canvas (cadangan WebGL2), tanpa pageerror', async ({ page }) => {
    const galat = pantauGalat(page)
    await webgpuPalsu(page)
    await page.goto('/')
    const wadah = page.locator('#hero [data-tingkat]')
    await expect(wadah).toHaveAttribute('data-tingkat', /penuh|standar/, { timeout: 20000 })
    await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
    await page.waitForTimeout(3000)
    await expect(wadah).not.toHaveAttribute('data-gagal')
    await expect(page.locator('#hero canvas')).toHaveCount(1)
    await expect(page.locator('#hero [data-poster]')).toBeVisible()
    expect(galat).toEqual([])
  })

  test('WebGPURenderer.init gagal total -> onGagal, ulang dengan standar (WebGL), tanpa pageerror', async ({ page }) => {
    const galat = pantauGalat(page)
    await webgpuPalsu(page)
    // Cadangan WebGL2 milik WebGPURenderer juga digagalkan: hanya kanvas adegan pertama yang ditolak.
    await page.addInitScript(() => {
      const asli = HTMLCanvasElement.prototype.getContext
      let ditolak: HTMLCanvasElement | null = null
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (this.isConnected && (ditolak === null || ditolak === this)) {
          ditolak = this
          throw new Error('konteks kanvas WebGPU sengaja digagalkan')
        }
        return (asli as (...a: unknown[]) => unknown).apply(this, args)
      } as typeof asli
    })
    await page.goto('/')
    const wadah = page.locator('#hero [data-tingkat]')
    await expect(wadah).toHaveAttribute('data-tingkat', 'standar', { timeout: 20000 })
    await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
    await page.waitForTimeout(3000)
    await expect(wadah).not.toHaveAttribute('data-gagal')
    await expect(page.locator('#hero canvas')).toHaveCount(1)
    await expect(page.locator('#hero [data-poster]')).toBeVisible()
    expect(galat).toEqual([])
  })
})

test('reduced-motion dinyalakan di tengah sesi -> adegan dilepas, kembali ke poster', async ({ page }) => {
  const galat = pantauGalat(page)
  await page.goto('/')
  const wadah = page.locator('#hero [data-tingkat]')
  await expect(wadah).not.toHaveAttribute('data-tingkat', 'menunggu', { timeout: 20000 })
  test.skip((await wadah.getAttribute('data-tingkat')) === 'ringan', 'Lingkungan ini tanpa WebGL; tidak ada adegan untuk dilepas.')
  await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(wadah).toHaveAttribute('data-tingkat', 'ringan')
  await expect(page.locator('#hero canvas')).toHaveCount(0)
  await expect(page.locator('#hero [data-poster]')).toBeVisible()
  expect(galat).toEqual([])
})

test.describe('showcase 3D: tombol jeda', () => {
  test('tombol muncul bersama canvas, jeda bertahan setelah muat ulang', async ({ page }) => {
    await page.goto('/')
    const wadah = page.locator('#hero [data-tingkat]')
    await expect(wadah).not.toHaveAttribute('data-tingkat', 'menunggu', { timeout: 20000 })
    test.skip((await wadah.getAttribute('data-tingkat')) === 'ringan', 'Lingkungan ini tanpa WebGL; tidak ada adegan.')
    await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
    const tombol = page.locator('#hero').getByRole('button', { name: 'Jeda animasi 3D' })
    await expect(tombol).toBeVisible()
    await expect(tombol).toHaveAttribute('aria-pressed', 'false')
    const kotak = (await tombol.boundingBox())!
    expect(kotak.width).toBeGreaterThanOrEqual(44)
    expect(kotak.height).toBeGreaterThanOrEqual(44)
    await tombol.click()
    const putar = page.locator('#hero').getByRole('button', { name: 'Putar animasi 3D' })
    await expect(putar).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(page.locator('#hero canvas')).toHaveCount(1, { timeout: 20000 })
    await expect(page.locator('#hero').getByRole('button', { name: 'Putar animasi 3D' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.evaluate(() => localStorage.removeItem('biinzz-3d-jeda'))
  })

  test('tingkat ringan (reduced-motion) -> tanpa tombol jeda', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('#hero [data-tingkat="ringan"]')).toHaveCount(1, { timeout: 20000 })
    await tungguSetelahIdle(page)
    await expect(page.locator('#hero').getByRole('button', { name: /animasi 3D/ })).toHaveCount(0)
  })
})

test('halaman berita tidak memuat kode Three.js', async ({ page }) => {
  test.setTimeout(90000) // dua rute bisa dikompilasi dingin oleh server dev
  const hitungThree = pantauSkrip(page)
  await page.goto('/berita')
  await expect(page.getByText('Berita Satu')).toBeVisible()
  await tungguSetelahIdle(page)
  await page.goto('/berita/berita-satu')
  await expect(page.getByRole('heading', { name: 'Berita Satu' })).toBeVisible()
  await tungguSetelahIdle(page)
  expect(await hitungThree()).toBe(0)
})
