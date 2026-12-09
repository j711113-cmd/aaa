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
  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    caregiver_id INTEGER NOT NULL REFERENCES caregivers(id) ON DELETE CASCADE,
    work_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    work_type TEXT NOT NULL DEFAULT '주간',
    memo TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '대기',
    approved_by TEXT NOT NULL DEFAULT '',
    approved_at TEXT,
    cancel_reason TEXT NOT NULL DEFAULT '',
    cancelled_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_assignments_date ON assignments(work_date);
  CREATE INDEX IF NOT EXISTS idx_assignments_caregiver ON assignments(caregiver_id, work_date);
`);

const assignmentColumns = db.prepare("PRAGMA table_info(assignments)").all() as Array<{ name: string }>;
const names = new Set(assignmentColumns.map((column) => column.name));
if (!names.has("approved_by")) db.exec("ALTER TABLE assignments ADD COLUMN approved_by TEXT NOT NULL DEFAULT ''");
if (!names.has("approved_at")) db.exec("ALTER TABLE assignments ADD COLUMN approved_at TEXT");
if (!names.has("cancel_reason")) db.exec("ALTER TABLE assignments ADD COLUMN cancel_reason TEXT NOT NULL DEFAULT ''");
if (!names.has("cancelled_at")) db.exec("ALTER TABLE assignments ADD COLUMN cancelled_at TEXT");

export default db;
