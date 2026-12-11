import * as migration_20261211_121329_initial from './20261211_121329_initial';
import * as migration_20261211_122157_effective_price from './20261211_122157_effective_price';

export const migrations = [
  {
    up: migration_20261211_121329_initial.up,
    down: migration_20261211_121329_initial.down,
    name: '20261211_121329_initial',
  },
  {
    up: migration_20261211_122157_effective_price.up,
    down: migration_20261211_122157_effective_price.down,
    name: '20261211_122157_effective_price'
  },
];
