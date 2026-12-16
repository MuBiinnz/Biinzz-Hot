import { describe, expect, it } from 'vitest'

import {
  SISTEM_IKLAN,
  applyTransitionKampanye,
  canTransitionKampanye,
  daftarTransisiKampanye,
  statusEfektif,
  type KampanyeTransisi,
} from './kampanye'
import { STATUS_KAMPANYE, type StatusKampanye } from './konstanta'

const NOW = new Date('2027-01-15T00:00:00Z')
const admin = { id: 1, role: 'admin', status: 'aktif' }
const editorIklan = { id: 2, role: 'editor', status: 'aktif', canManageAds: true }
const editor = { id: 3, role: 'editor', status: 'aktif' }
const kontributor = { id: 4, role: 'contributor', status: 'aktif', canManageAds: true }

const k = (status: StatusKampanye, extra: Partial<KampanyeTransisi> = {}): KampanyeTransisi => ({
  id: 10,
  status,
  startAt: '2027-01-10T00:00:00Z',
  endAt: '2027-01-20T00:00:00Z',
  agreedPrice: 1_000_000,
  payments: [{ amount: 1_000_000, status: 'lunas' }],
  slots: [1],
  ...extra,
})

/** Tabel transisi §6.2: [dari, ke] yang sah (syarat terpenuhi oleh fixture di atas + alasan). */
const SAH: [StatusKampanye, StatusKampanye][] = [
  ['draft', 'submitted'],
  ['submitted', 'under_review'],
  ['under_review', 'awaiting_payment'],
  ['awaiting_payment', 'scheduled'],
  ['scheduled', 'active'],
  ['active', 'paused'],
  ['paused', 'active'],
  ...(
    [
      'draft',
      'submitted',
      'under_review',
      'awaiting_payment',
      'scheduled',
      'active',
      'paused',
    ] as const
  ).flatMap((s): [StatusKampanye, StatusKampanye][] => [
    [s, 'rejected'],
    [s, 'cancelled'],
  ]),
  ['rejected', 'cancelled'],
]
const SELESAI: StatusKampanye[] = ['scheduled', 'active', 'paused']

describe('canTransitionKampanye: tabel lengkap', () => {
  for (const dari of STATUS_KAMPANYE) {
    for (const ke of STATUS_KAMPANYE) {
      const sah = SAH.some(([a, b]) => a === dari && b === ke)
      const keSelesai = ke === 'completed' && SELESAI.includes(dari)
      it(`${dari} → ${ke}: ${sah || keSelesai ? 'sah' : 'tidak sah'}`, () => {
        const lewat = keSelesai ? new Date('2027-01-21T00:00:00Z') : NOW
        const hasil = canTransitionKampanye(k(dari), admin, ke, lewat, { reason: 'alasan uji' })
        if (sah || keSelesai) expect(hasil).toEqual({ ok: true })
        else expect(hasil).toMatchObject({ ok: false, kode: 'tidak_sah' })
      })
    }
  }
})

describe('wewenang', () => {
  it('editor tanpa flag dan contributor ber-flag ditolak; editor ber-flag boleh; tanpa sesi = sesi', () => {
    expect(canTransitionKampanye(k('draft'), editor, 'submitted', NOW)).toMatchObject({
      kode: 'wewenang',
    })
    expect(canTransitionKampanye(k('draft'), kontributor, 'submitted', NOW)).toMatchObject({
      kode: 'wewenang',
    })
    expect(canTransitionKampanye(k('draft'), editorIklan, 'submitted', NOW)).toEqual({ ok: true })
    expect(canTransitionKampanye(k('draft'), null, 'submitted', NOW)).toMatchObject({
      kode: 'sesi',
    })
  })

  it('sistem hanya boleh mengaktifkan dan menyelesaikan', () => {
    expect(canTransitionKampanye(k('scheduled'), SISTEM_IKLAN, 'active', NOW)).toEqual({ ok: true })
    expect(
      canTransitionKampanye(
        k('active'),
        SISTEM_IKLAN,
        'completed',
        new Date('2027-01-20T00:00:00Z'),
      ),
    ).toEqual({ ok: true })
    expect(
      canTransitionKampanye(k('active'), SISTEM_IKLAN, 'paused', NOW, { reason: 'x' }),
    ).toMatchObject({ kode: 'wewenang' })
    expect(canTransitionKampanye(k('draft'), SISTEM_IKLAN, 'submitted', NOW)).toMatchObject({
      kode: 'wewenang',
    })
  })
})

describe('syarat', () => {
  it('alasan wajib untuk tolak, jeda, batal; spasi saja tidak dihitung', () => {
    for (const [dari, ke] of [
      ['under_review', 'rejected'],
      ['active', 'paused'],
      ['scheduled', 'cancelled'],
    ] as const) {
      expect(canTransitionKampanye(k(dari), admin, ke, NOW, { reason: '   ' })).toMatchObject({
        ok: false,
        kode: 'syarat',
      })
    }
    expect(
      canTransitionKampanye(k('active'), admin, 'paused', NOW, { reason: 'x'.repeat(501) }),
    ).toMatchObject({ kode: 'syarat' })
  })

  it('pengajuan butuh minimal satu slot', () => {
    expect(canTransitionKampanye(k('draft', { slots: [] }), admin, 'submitted', NOW)).toMatchObject(
      {
        kode: 'syarat',
      },
    )
  })

  it('pembayaran kurang → tidak bisa dijadwalkan tanpa override + alasan', () => {
    const kurang = k('awaiting_payment', {
      payments: [
        { amount: 600_000, status: 'lunas' },
        { amount: 400_000, status: 'menunggu' },
      ],
    })
    const tanpa = canTransitionKampanye(kurang, admin, 'scheduled', NOW)
    expect(tanpa).toMatchObject({ ok: false, kode: 'syarat' })
    expect(!tanpa.ok && tanpa.reason).toContain('Rp600.000')
    expect(
      canTransitionKampanye(kurang, admin, 'scheduled', NOW, { override: true }),
    ).toMatchObject({ ok: false })
    expect(
      canTransitionKampanye(kurang, admin, 'scheduled', NOW, {
        override: true,
        reason: 'Termin 2',
      }),
    ).toEqual({ ok: true })
  })

  it('tidak bisa menjadwalkan kampanye yang periodenya sudah lewat', () => {
    expect(
      canTransitionKampanye(
        k('awaiting_payment', { endAt: '2027-01-15T00:00:00Z' }),
        admin,
        'scheduled',
        NOW,
      ),
    ).toMatchObject({ kode: 'syarat' })
  })

  it('aktif hanya saat mulai ≤ now < selesai; selesai hanya saat now ≥ selesai', () => {
    const awal = k('scheduled', { startAt: '2027-01-15T00:00:01Z' })
    expect(canTransitionKampanye(awal, admin, 'active', NOW)).toMatchObject({ kode: 'syarat' })
    expect(
      canTransitionKampanye(k('scheduled', { startAt: NOW.toISOString() }), admin, 'active', NOW),
    ).toEqual({ ok: true })
    expect(
      canTransitionKampanye(k('active'), admin, 'completed', new Date('2027-01-19T23:59:59Z')),
    ).toMatchObject({ kode: 'syarat' })
    expect(
      canTransitionKampanye(k('paused'), admin, 'active', new Date('2027-01-20T00:00:00Z')),
    ).toMatchObject({ kode: 'syarat' })
  })
})

describe('applyTransitionKampanye', () => {
  it('menyimpan alasan dan mencatat audit', () => {
    const r = applyTransitionKampanye(k('active'), admin, 'paused', NOW, {
      reason: ' Materi salah ',
    })
    expect(r).toEqual({
      ok: true,
      patch: { status: 'paused', statusReason: 'Materi salah' },
      audit: {
        actor: 1,
        action: 'kampanye.transisi',
        entityType: 'campaigns',
        entityId: '10',
        meta: { dari: 'active', ke: 'paused', alasan: 'Materi salah' },
      },
    })
  })

  it('override pembayaran ditandai di status dan audit; transisi tanpa alasan menghapus alasan lama', () => {
    const r = applyTransitionKampanye(
      k('awaiting_payment', { payments: [] }),
      admin,
      'scheduled',
      NOW,
      { override: true, reason: 'Klien tetap' },
    )
    expect(r.ok && r.patch).toEqual({
      status: 'scheduled',
      statusReason: 'Override pembayaran: Klien tetap',
    })
    expect(r.ok && r.audit.meta).toEqual({
      dari: 'awaiting_payment',
      ke: 'scheduled',
      alasan: 'Klien tetap',
      override: true,
      totalLunas: 0,
      agreedPrice: 1_000_000,
    })
    const lunas = applyTransitionKampanye(k('awaiting_payment'), admin, 'scheduled', NOW)
    expect(lunas.ok && lunas.patch.statusReason).toBeNull()
    expect(lunas.ok && lunas.audit.meta.override).toBeUndefined()
    const sistem = applyTransitionKampanye(k('scheduled'), SISTEM_IKLAN, 'active', NOW)
    expect(sistem.ok && sistem.audit.actor).toBeNull()
  })
})

describe('daftarTransisiKampanye & statusEfektif', () => {
  it('menawarkan tombol sesuai status dan wewenang', () => {
    expect(daftarTransisiKampanye(k('active'), admin).sort()).toEqual(
      ['cancelled', 'completed', 'paused', 'rejected'].sort(),
    )
    expect(daftarTransisiKampanye(k('completed'), admin)).toEqual([])
    expect(daftarTransisiKampanye(k('draft'), editor)).toEqual([])
  })

  it('dengan jam: tombol tayang/selesai/lanjut hanya muncul saat waktunya terpenuhi', () => {
    const belumMulai = new Date('2027-01-05T00:00:00Z')
    expect(daftarTransisiKampanye(k('scheduled'), admin, belumMulai).sort()).toEqual(
      ['cancelled', 'rejected'].sort(),
    )
    expect(daftarTransisiKampanye(k('scheduled'), admin, NOW).sort()).toEqual(
      ['active', 'cancelled', 'rejected'].sort(),
    )
    const lewat = new Date('2027-01-21T00:00:00Z')
    expect(daftarTransisiKampanye(k('paused'), admin, lewat).sort()).toEqual(
      ['cancelled', 'completed', 'rejected'].sort(),
    )
    expect(daftarTransisiKampanye(k('awaiting_payment'), admin, NOW)).toContain('scheduled')
  })

  it('terjadwal dalam periode = tayang; lewat periode = selesai; status lain tetap', () => {
    expect(statusEfektif(k('scheduled'), NOW)).toBe('active')
    expect(statusEfektif(k('scheduled'), new Date('2027-01-09T00:00:00Z'))).toBe('scheduled')
    expect(statusEfektif(k('active'), new Date('2027-01-20T00:00:00Z'))).toBe('completed')
    expect(statusEfektif(k('paused'), new Date('2027-02-01T00:00:00Z'))).toBe('paused')
  })
})
