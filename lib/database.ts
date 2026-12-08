import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

const globalForDb = globalThis as typeof globalThis & { careDb?: Database.Database };
const db = globalForDb.careDb ?? new Database(path.join(dataDir, "care.db"));
if (process.env.NODE_ENV !== "production") globalForDb.careDb = db;

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name TEXT NOT NULL,
    guardian_name TEXT NOT NULL,
    guardian_phone TEXT NOT NULL,
    guardian_relation TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    care_start TEXT NOT NULL DEFAULT '',
    care_end TEXT NOT NULL DEFAULT '',
    care_notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '활성',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS caregivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    certificate TEXT NOT NULL DEFAULT '',
    experience TEXT NOT NULL DEFAULT '',
    preferred_area TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '활성',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS availability (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    caregiver_id INTEGER NOT NULL REFERENCES caregivers(id) ON DELETE CASCADE,
    weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    UNIQUE(caregiver_id, weekday)
  );
`);

export default db;
