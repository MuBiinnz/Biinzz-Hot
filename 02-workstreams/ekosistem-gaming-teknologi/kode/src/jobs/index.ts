import type { JobsConfig } from 'payload'

import { isAdminPlus, type PenggunaAkses } from '@/access/peran'
import { terbitkanJadwalJatuhTempo } from '@/lib/editorial/jadwal'
import { rapikanStatusKampanye } from '@/lib/iklan/transisi-kampanye'

export const ANTREAN_JADWAL = 'jadwal'
/** Setiap 5 menit (detik ke-0). Format cron Payload: detik menit jam tanggal bulan hari. */
export const CRON_JADWAL = '0 */5 * * * *'

const adminPlus = ({ req }: { req: { user?: unknown } }) =>
  isAdminPlus((req.user as PenggunaAkses | null | undefined) ?? null)

/**
 * Job latar (TDD §6.1, §6.2): merapikan artikel terjadwal dan status kampanye iklan. Berjalan di server Node
 * yang hidup terus (`next start` di VPS/Docker), bukan di serverless. Dimatikan saat test.
 */
export const jobs: JobsConfig = {
  access: { run: adminPlus, queue: adminPlus, cancel: adminPlus },
  tasks: [
    {
      slug: 'rapikanJadwalArtikel',
      label: 'Terbitkan artikel terjadwal',
      retries: 0,
      schedule: [{ cron: CRON_JADWAL, queue: ANTREAN_JADWAL }],
      outputSchema: [
        { name: 'diterbitkan', type: 'number', required: true },
        { name: 'gagal', type: 'number', required: true },
      ],
      handler: async ({ req }) => ({ output: await terbitkanJadwalJatuhTempo(req.payload) }),
    },
    {
      slug: 'rapikanStatusKampanye',
      label: 'Rapikan status kampanye iklan',
      retries: 0,
      schedule: [{ cron: CRON_JADWAL, queue: ANTREAN_JADWAL }],
      outputSchema: [
        { name: 'diaktifkan', type: 'number', required: true },
        { name: 'diselesaikan', type: 'number', required: true },
      ],
      handler: async ({ req }) => ({ output: await rapikanStatusKampanye(req.payload) }),
    },
  ],
  autoRun: [{ cron: CRON_JADWAL, queue: ANTREAN_JADWAL, limit: 5 }],
  shouldAutoRun: () => !process.env.VITEST,
  deleteJobOnComplete: true,
}
