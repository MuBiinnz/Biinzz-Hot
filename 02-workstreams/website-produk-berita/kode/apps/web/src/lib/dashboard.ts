import type { Payload } from 'payload'

export type RingkasanDashboard = {
  pendaftarMenunggu: number
  laporanBaru: number
  briefBaru: number
  menungguPersetujuan: number
}

export async function ringkasanDashboard(payload: Payload): Promise<RingkasanDashboard> {
  const hitung = async (collection: 'users' | 'laporan' | 'brief' | 'artikel', status: string) =>
    (
      await payload.count({
        collection,
        where: { status: { equals: status } },
        overrideAccess: true,
      })
    ).totalDocs
  const [pendaftarMenunggu, laporanBaru, briefBaru, menungguPersetujuan] = await Promise.all([
    hitung('users', 'menunggu'),
    hitung('laporan', 'baru'),
    hitung('brief', 'baru'),
    hitung('artikel', 'menunggu-persetujuan'),
  ])
  return { pendaftarMenunggu, laporanBaru, briefBaru, menungguPersetujuan }
}
