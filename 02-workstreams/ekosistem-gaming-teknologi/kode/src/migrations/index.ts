import * as migration_20261214_085803_awal from './20261214_085803_awal';
import * as migration_20261215_022919_artikel_kategori_tag from './20261215_022919_artikel_kategori_tag';
import * as migration_20261215_043220_layanan_portofolio_halaman from './20261215_043220_layanan_portofolio_halaman';
import * as migration_20261215_044026_hero_beranda from './20261215_044026_hero_beranda';
import * as migration_20261215_045430_contact_leads from './20261215_045430_contact_leads';
import * as migration_20261215_074625_editorial_review_audit from './20261215_074625_editorial_review_audit';
import * as migration_20261215_082338_jobs_jadwal from './20261215_082338_jobs_jadwal';
import * as migration_20261215_090312_notifikasi from './20261215_090312_notifikasi';
import * as migration_20261216_032913_iklan from './20261216_032913_iklan';
import * as migration_20261216_041554_event_iklan from './20261216_041554_event_iklan';

export const migrations = [
  {
    up: migration_20261214_085803_awal.up,
    down: migration_20261214_085803_awal.down,
    name: '20261214_085803_awal',
  },
  {
    up: migration_20261215_022919_artikel_kategori_tag.up,
    down: migration_20261215_022919_artikel_kategori_tag.down,
    name: '20261215_022919_artikel_kategori_tag',
  },
  {
    up: migration_20261215_043220_layanan_portofolio_halaman.up,
    down: migration_20261215_043220_layanan_portofolio_halaman.down,
    name: '20261215_043220_layanan_portofolio_halaman',
  },
  {
    up: migration_20261215_044026_hero_beranda.up,
    down: migration_20261215_044026_hero_beranda.down,
    name: '20261215_044026_hero_beranda',
  },
  {
    up: migration_20261215_045430_contact_leads.up,
    down: migration_20261215_045430_contact_leads.down,
    name: '20261215_045430_contact_leads',
  },
  {
    up: migration_20261215_074625_editorial_review_audit.up,
    down: migration_20261215_074625_editorial_review_audit.down,
    name: '20261215_074625_editorial_review_audit',
  },
  {
    up: migration_20261215_082338_jobs_jadwal.up,
    down: migration_20261215_082338_jobs_jadwal.down,
    name: '20261215_082338_jobs_jadwal',
  },
  {
    up: migration_20261215_090312_notifikasi.up,
    down: migration_20261215_090312_notifikasi.down,
    name: '20261215_090312_notifikasi',
  },
  {
    up: migration_20261216_032913_iklan.up,
    down: migration_20261216_032913_iklan.down,
    name: '20261216_032913_iklan',
  },
  {
    up: migration_20261216_041554_event_iklan.up,
    down: migration_20261216_041554_event_iklan.down,
    name: '20261216_041554_event_iklan'
  },
];
