'use client'

import { Button } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

/** Menandai satu notifikasi (`id`) atau semua yang belum dibaca sebagai sudah dibaca. */
export function TandaiDibaca({ id }: { id?: number }) {
  const router = useRouter()
  const [proses, setProses] = useState(false)
  const [galat, setGalat] = useState(false)

  async function tandai() {
    setProses(true)
    setGalat(false)
    const url = id
      ? `/api/notifications/${id}`
      : '/api/notifications?where[readAt][exists]=false&limit=100'
    try {
      const res = await fetch(url, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readAt: new Date().toISOString() }),
      })
      if (!res.ok) throw new Error(String(res.status))
      router.refresh()
    } catch {
      setGalat(true)
    }
    setProses(false)
  }

  return (
    <>
      <Button
        type="button"
        buttonStyle={id ? 'secondary' : 'primary'}
        size="small"
        disabled={proses}
        onClick={() => void tandai()}
      >
        {proses ? 'Menyimpan…' : id ? 'Tandai dibaca' : 'Tandai semua dibaca'}
      </Button>
      {galat && (
        <span role="alert" className="dasbor-editorial__galat">
          Gagal menyimpan. Coba lagi.
        </span>
      )}
    </>
  )
}
