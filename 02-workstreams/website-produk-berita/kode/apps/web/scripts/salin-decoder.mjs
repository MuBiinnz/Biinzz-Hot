// Menyalin decoder Draco & Basis (KTX2) milik three ke public/three/ agar disajikan dari situs sendiri (tanpa CDN).
// Lokasi `three` dicari lewat resolusi modul, bukan path tetap, karena hoisting workspace bisa berubah.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(akar, 'package.json'))
// package.json three tidak diekspor; resolusi lewat satu berkas decoder yang diekspor ("./examples/jsm/*").
const sumberDraco = path.dirname(require.resolve('three/examples/jsm/libs/draco/gltf/draco_decoder.js'))
const sumberBasis = path.dirname(require.resolve('three/examples/jsm/libs/basis/basis_transcoder.js'))

const salinan = [
  [sumberDraco, path.join(akar, 'public', 'three', 'draco')],
  [sumberBasis, path.join(akar, 'public', 'three', 'basis')],
]

for (const [sumber, tujuan] of salinan) {
  if (!existsSync(sumber)) throw new Error(`Decoder tidak ditemukan: ${sumber}`)
  rmSync(tujuan, { recursive: true, force: true })
  mkdirSync(tujuan, { recursive: true })
  cpSync(sumber, tujuan, { recursive: true })
}
console.log('Decoder Draco/Basis disalin ke public/three/')
