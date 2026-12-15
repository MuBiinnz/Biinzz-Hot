import * as migration_20261214_085803_awal from './20261214_085803_awal';
import * as migration_20261215_022919_artikel_kategori_tag from './20261215_022919_artikel_kategori_tag';

export const migrations = [
  {
    up: migration_20261214_085803_awal.up,
    down: migration_20261214_085803_awal.down,
    name: '20261214_085803_awal',
  },
  {
    up: migration_20261215_022919_artikel_kategori_tag.up,
    down: migration_20261215_022919_artikel_kategori_tag.down,
    name: '20261215_022919_artikel_kategori_tag'
  },
];
