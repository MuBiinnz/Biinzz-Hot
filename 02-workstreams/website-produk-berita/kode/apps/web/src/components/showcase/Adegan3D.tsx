'use client'

// Modul ini hanya boleh dimuat lewat import() dari Showcase, agar Three.js tidak masuk bundel halaman lain.
import { Canvas, useFrame, useLoader, useThree, type GLProps } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { BatasGalat } from './BatasGalat'
import { Box3, Vector3, type Group, type Mesh, type WebGLRenderer } from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { PropsAdegan } from './jenis'

type PabrikGL = Extract<GLProps, (bawaan: never) => Promise<unknown>>
type BawaanGL = Parameters<PabrikGL>[0]

const HIJAU = '#7CF29A'
const BIRU = '#7AA7FF'
const TERANG = '#EEF1FA'

// Satu pool worker Draco/KTX2 untuk seluruh halaman; tidak dibuat ulang per mount.
let draco: DRACOLoader | null = null
let ktx2: KTX2Loader | null = null
const pemuatDraco = () => (draco ??= new DRACOLoader().setDecoderPath('/three/draco/'))
const pemuatKtx2 = () => (ktx2 ??= new KTX2Loader().setTranscoderPath('/three/basis/'))

function Model({ url }: { url: string }) {
  const gl = useThree((s) => s.gl)
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    loader.setDRACOLoader(pemuatDraco())
    loader.setKTX2Loader(pemuatKtx2().detectSupport(gl as WebGLRenderer))
    loader.setMeshoptDecoder(MeshoptDecoder)
  })
  const { skala, pusat } = useMemo(() => {
    const kotak = new Box3().setFromObject(gltf.scene)
    const ukuran = kotak.getSize(new Vector3())
    const terbesar = Math.max(ukuran.x, ukuran.y, ukuran.z) || 1
    return { skala: 2.6 / terbesar, pusat: kotak.getCenter(new Vector3()) }
  }, [gltf])
  const grup = useRef<Group>(null)
  useFrame((_, d) => {
    if (grup.current) grup.current.rotation.y += d * 0.3
  })
  return (
    <group ref={grup} scale={skala}>
      <primitive object={gltf.scene} position={[-pusat.x, -pusat.y, -pusat.z]} />
    </group>
  )
}

const IKOSAHEDRON: { posisi: [number, number, number]; ukuran: number; warna: string }[] = [
  { posisi: [-1.9, 1.1, -0.6], ukuran: 0.38, warna: BIRU },
  { posisi: [1.8, -1.2, 0.2], ukuran: 0.3, warna: HIJAU },
  { posisi: [1.5, 1.4, -1], ukuran: 0.22, warna: TERANG },
  { posisi: [-1.4, -1.3, 0.4], ukuran: 0.26, warna: BIRU },
]

function Ikosahedron({ posisi, ukuran, warna, i }: (typeof IKOSAHEDRON)[number] & { i: number }) {
  const ref = useRef<Mesh>(null)
  useFrame((s, d) => {
    if (!ref.current) return
    ref.current.rotation.x += d * 0.2
    ref.current.rotation.y += d * 0.25
    ref.current.position.y = posisi[1] + Math.sin(s.clock.elapsedTime * 0.6 + i) * 0.12
  })
  return (
    <mesh ref={ref} position={posisi}>
      <icosahedronGeometry args={[ukuran, 0]} />
      <meshStandardMaterial color={warna} roughness={0.35} metalness={0.2} flatShading />
    </mesh>
  )
}

function BentukProsedural() {
  const grup = useRef<Group>(null)
  const simpul = useRef<Mesh>(null)
  const { width, height } = useThree((s) => s.viewport)
  // Layar lebar: bentuk di sisi kanan, menjauhi teks hero. Layar sempit: kecil di pojok bawah.
  const lebar = width > 6
  const posisi: [number, number, number] = lebar ? [width * 0.24, 0, 0] : [width * 0.28, -height * 0.22, -1]
  const skala = lebar ? 1 : 0.6
  useFrame((_, d) => {
    if (grup.current) grup.current.rotation.y += d * 0.08
    if (simpul.current) {
      simpul.current.rotation.x += d * 0.15
      simpul.current.rotation.y += d * 0.2
    }
  })
  return (
    <group ref={grup} position={posisi} scale={skala}>
      <mesh ref={simpul}>
        <torusKnotGeometry args={[0.85, 0.26, 180, 24]} />
        <meshStandardMaterial color={HIJAU} roughness={0.3} metalness={0.4} />
      </mesh>
      {IKOSAHEDRON.map((b, i) => (
        <Ikosahedron key={i} i={i} {...b} />
      ))}
    </group>
  )
}

export function Adegan3D({ tingkat, modelUrl, aktif, onGagal, onSiap }: PropsAdegan) {
  const gl = useMemo<GLProps>(() => {
    if (tingkat !== 'penuh') return { antialias: true, alpha: true, powerPreference: 'high-performance' }
    return async (bawaan: BawaanGL) => {
      try {
        const { WebGPURenderer } = await import('three/webgpu')
        const renderer = new WebGPURenderer({ ...bawaan, antialias: true, alpha: true } as ConstructorParameters<
          typeof WebGPURenderer
        >[0])
        await renderer.init()
        return renderer as unknown as WebGLRenderer
      } catch {
        // Showcase akan memasang ulang adegan dengan tingkat standar (WebGL).
        onGagal('webgpu')
        return new Promise<never>(() => {})
      }
    }
  }, [tingkat, onGagal])

  // Lepas pendengar saat unmount, agar konteks yang hilang karena teardown tidak dianggap gagal.
  const lepasPendengar = useRef<(() => void) | null>(null)
  useEffect(() => () => lepasPendengar.current?.(), [])

  return (
    <Canvas
      gl={gl}
      dpr={tingkat === 'penuh' ? [1, 2] : [1, 1.5]}
      frameloop={aktif ? 'always' : 'demand'}
      camera={{ position: [0, 0, 6], fov: 40 }}
      onCreated={({ gl: renderer }) => {
        const el = renderer.domElement
        const hilang = (e: Event) => {
          e.preventDefault()
          onGagal('webgl')
        }
        el.addEventListener('webglcontextlost', hilang, { once: true })
        lepasPendengar.current = () => el.removeEventListener('webglcontextlost', hilang)
        onSiap()
      }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-4, -2, 2]} intensity={12} color={BIRU} />
      {/* Error muat GLB ditangkap di sini, terpisah dari error renderer, agar langsung kembali ke poster. */}
      <BatasGalat onGagal={() => onGagal('model')}>
        <Suspense fallback={null}>{modelUrl ? <Model url={modelUrl} /> : <BentukProsedural />}</Suspense>
      </BatasGalat>
    </Canvas>
  )
}
