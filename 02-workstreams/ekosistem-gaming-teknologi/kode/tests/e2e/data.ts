import type { APIRequestContext } from '@playwright/test'
import sharp from 'sharp'

import { paragrafLexical } from '../../src/seed/lexical'

/**
 * Data uji E2E lewat REST API. Akun ini hanya untuk DB uji sekali pakai (CI membuat DB kosong):
 * dibuat lewat first-register, jadi tidak bisa dipakai bila DB sudah punya pengguna lain.
 */
const AKUN = {
  email: 'e2e@biinzzhot.test',
  password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
  name: 'Penulis E2E',
}

export const SLUG = {
  terbit: 'e2e-artikel-terbit',
  draft: 'e2e-artikel-draft',
  penulis: 'penulis-e2e',
  kategori: 'e2e-kategori',
}

export async function masuk(api: APIRequestContext): Promise<string | null> {
  const res = await api.post('/api/users/login', {
    data: { email: AKUN.email, password: AKUN.password },
  })
  if (res.ok()) return (await res.json()).token
  const daftar = await api.post('/api/users/first-register', { data: AKUN })
  if (!daftar.ok()) return null
  const ulang = await api.post('/api/users/login', {
    data: { email: AKUN.email, password: AKUN.password },
  })
  return ulang.ok() ? (await ulang.json()).token : null
}

interface Dok {
  id: number
  status?: string
}

async function pastikanDok(
  api: APIRequestContext,
  token: string,
  koleksi: string,
  slug: string,
  data: Record<string, unknown>,
): Promise<Dok> {
  const headers = { Authorization: `JWT ${token}` }
  const ada = await api.get(`/api/${koleksi}?where[slug][equals]=${slug}&depth=0`, { headers })
  const docs = (await ada.json()).docs
  if (docs?.length) return docs[0]
  const res = await api.post(`/api/${koleksi}`, { headers, data: { slug, ...data } })
  if (!res.ok()) throw new Error(`Gagal membuat ${koleksi}/${slug}: ${await res.text()}`)
  return (await res.json()).doc
}

const pastikan = async (...args: Parameters<typeof pastikanDok>) => (await pastikanDok(...args)).id

/** Mengubah status artikel lewat endpoint transisi (satu-satunya jalur, TDD §6.1). */
export async function transisi(
  api: APIRequestContext,
  token: string,
  id: number,
  to: string,
  extra: Record<string, unknown> = {},
) {
  return api.post(`/api/articles/${id}/transition`, {
    headers: { Authorization: `JWT ${token}` },
    data: { to, ...extra },
  })
}

/** draft → submitted → in_review → approved → published, mulai dari status sekarang. */
async function terbitkan(api: APIRequestContext, token: string, dok: Dok) {
  const urutan = ['draft', 'submitted', 'in_review', 'approved', 'published']
  for (const ke of urutan.slice(urutan.indexOf(dok.status ?? 'draft') + 1)) {
    const res = await transisi(api, token, dok.id, ke)
    if (!res.ok()) throw new Error(`Transisi ke ${ke} gagal: ${await res.text()}`)
  }
}

/** Gambar utama uji (wajib sebelum artikel bisa dikirim ke review). */
export async function pastikanGambar(api: APIRequestContext, token: string): Promise<number> {
  const headers = { Authorization: `JWT ${token}` }
  const alt = 'Gambar uji E2E'
  const ada = await api.get(`/api/media?where[alt][equals]=${encodeURIComponent(alt)}&depth=0`, {
    headers,
  })
  const docs = (await ada.json()).docs
  if (docs?.length) return docs[0].id
  const buffer = await sharp({
    create: { width: 1200, height: 675, channels: 3, background: '#1d2a44' },
  })
    .png()
    .toBuffer()
  const res = await api.post('/api/media', {
    headers,
    multipart: {
      file: { name: 'e2e.png', mimeType: 'image/png', buffer },
      _payload: JSON.stringify({ alt }),
    },
  })
  if (!res.ok()) throw new Error(`Gagal upload gambar uji: ${await res.text()}`)
  return (await res.json()).doc.id
}

/** Menyiapkan data uji. Mengembalikan false bila DB bukan DB uji (akun E2E tidak bisa dipakai). */
export async function siapkanData(api: APIRequestContext): Promise<boolean> {
  const token = await masuk(api)
  if (!token) return false

  const kategori = await pastikan(api, token, 'categories', SLUG.kategori, {
    name: 'E2E Kategori',
  })
  const tag = await pastikan(api, token, 'tags', 'e2e-tag', { name: 'e2e-tag' })
  const isi = paragrafLexical('Paragraf pertama artikel uji E2E.')
  // Tautan berbahaya di isi: harus dirender sebagai teks biasa.
  ;(isi.root.children[0].children as unknown[]).push({
    type: 'link',
    version: 3,
    direction: null,
    format: '',
    indent: 0,
    fields: { url: 'javascript:alert(1)', newTab: false, linkType: 'custom' },
    children: [
      {
        type: 'text',
        text: ' tautan jahat',
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      },
    ],
  })
  const gambar = await pastikanGambar(api, token)
  const terbit = await pastikanDok(api, token, 'articles', SLUG.terbit, {
    title: 'E2E artikel terbit',
    excerpt: 'Ringkasan artikel uji E2E.',
    body: isi,
    featuredImage: gambar,
    sponsored: true,
    category: kategori,
    tags: [tag],
    sources: [{ label: 'Sumber resmi uji', url: 'https://example.com/sumber' }],
  })
  await terbitkan(api, token, terbit)
  await pastikan(api, token, 'services', 'e2e-layanan', {
    title: 'E2E Layanan',
    summary: 'Ringkasan layanan uji E2E.',
    published: true,
  })
  await pastikan(api, token, 'portfolio-items', 'e2e-proyek', {
    title: 'E2E Proyek',
    description: 'Deskripsi proyek uji E2E.',
    category: 'Company profile',
    url: 'https://example.com/proyek',
    published: true,
  })
  await pastikan(api, token, 'pages', 'tentang', { title: 'Tentang E2E', published: true })
  // Sengaja belum terbit: route harus 404 dan tidak muncul di footer.
  await pastikan(api, token, 'pages', 'kebijakan-privasi', {
    title: 'Kebijakan Privasi E2E',
    published: false,
  })
  await pastikan(api, token, 'articles', SLUG.draft, {
    title: 'E2E artikel draft',
    category: kategori,
  })
  return true
}
