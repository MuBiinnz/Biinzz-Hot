'use client'

import { useSyncExternalStore } from 'react'

type Tema = 'light' | 'dark'

function berlangganan(ubah: () => void) {
  const pengamat = new MutationObserver(ubah)
  pengamat.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => pengamat.disconnect()
}

const temaSekarang = () => (document.documentElement.dataset.theme as Tema | undefined) ?? 'light'

export function ToggleTema() {
  // Server tidak tahu tema pengunjung, jadi label umum dipakai sampai hidrasi.
  const tema = useSyncExternalStore(berlangganan, temaSekarang, () => null)
  const gelap = tema === 'dark'
  const label =
    tema === null ? 'Ganti tema' : gelap ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'

  return (
    <button
      type="button"
      onClick={() => {
        const baru: Tema = gelap ? 'light' : 'dark'
        document.documentElement.dataset.theme = baru
        try {
          localStorage.setItem('tema', baru)
        } catch {
          // Penyimpanan diblokir (mode privat): tema tetap berganti untuk sesi ini.
        }
      }}
      aria-label={label}
      title={label}
      className="inline-flex size-11 items-center justify-center rounded-sm border border-garis-kontrol text-teks transition-colors hover:border-teks hover:bg-latar"
    >
      {/* Bulan saat terang (aksi: ke gelap), matahari saat gelap. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      >
        {gelap ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  )
}
