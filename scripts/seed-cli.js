import { seed, seedIfEmpty } from '../src/seed.js';

if (seedIfEmpty()) {
  console.log('Demo data loaded.');
} else {
  console.log('Database already has data. Run `npm run reset` to wipe it and load fresh demo data.');
}
void seed;
