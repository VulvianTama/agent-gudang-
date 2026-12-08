import fs from 'node:fs';
import path from 'node:path';
import { createInitialDatabase, type DatabaseState } from './seed.js';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let memoryDb: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (memoryDb) return memoryDb;

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memoryDb = JSON.parse(raw) as DatabaseState;
      return memoryDb;
    } catch {
      // Fallback ke seed jika file korup
    }
  }

  memoryDb = createInitialDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: DatabaseState): void {
  memoryDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export function resetDb(): DatabaseState {
  const fresh = createInitialDatabase();
  saveDb(fresh);
  return fresh;
}
