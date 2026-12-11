import * as migration_20261208_025919_initial from './20261208_025919_initial';
import * as migration_20261208_084351_f6_model_3d from './20261208_084351_f6_model_3d';

export const migrations = [
  {
    up: migration_20261208_025919_initial.up,
    down: migration_20261208_025919_initial.down,
    name: '20261208_025919_initial',
  },
  {
    up: migration_20261208_084351_f6_model_3d.up,
    down: migration_20261208_084351_f6_model_3d.down,
    name: '20261208_084351_f6_model_3d'
  },
];
