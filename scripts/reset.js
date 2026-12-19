import { rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(import.meta.dirname, '..', 'data');

for (const file of ['resource.db', 'resource.db-wal', 'resource.db-shm']) {
  rmSync(path.join(dataDir, file), { force: true });
}
rmSync(path.join(dataDir, 'uploads'), { recursive: true, force: true });
mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });

const { seed } = await import('../src/seed.js');
const result = seed();
console.log(`Database reset and seeded: ${result.users} users, ${result.listings} listings, ${result.requests} requests.`);
