import type { ServerProps } from 'payload'
import { ringkasanDashboard } from '@/lib/dashboard'

export default async function RingkasanDashboard({ payload, user }: ServerProps) {
  if ((user as { role?: string } | null | undefined)?.role !== 'admin') return null
  const r = await ringkasanDashboard(payload)
  const kartu = [
    {
      label: 'Pendaftar menunggu',
      angka: r.pendaftarMenunggu,
      href: '/admin/collections/users?where[status][equals]=menunggu',
    },
    {
      label: 'Laporan baru',
      angka: r.laporanBaru,
      href: '/admin/collections/laporan?where[status][equals]=baru',
    },
    {
      label: 'Brief baru',
      angka: r.briefBaru,
      href: '/admin/collections/brief?where[status][equals]=baru',
    },
    {
      label: 'Konten menunggu persetujuan',
      angka: r.menungguPersetujuan,
      href: '/admin/collections/artikel?where[status][equals]=menunggu-persetujuan',
    },
  ]
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 16,
        marginBottom: 24,
      }}
    >
      {kartu.map((k) => (
        <a
          key={k.label}
          href={k.href}
          style={{
            display: 'block',
            padding: 16,
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: 4,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 700 }}>{k.angka}</div>
          <div>{k.label}</div>
        </a>
      ))}
    </div>
  )
}
