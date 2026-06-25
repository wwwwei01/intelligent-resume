import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "resume.db");

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqlite = new Database(DB_PATH);

// Enable WAL mode for better performance
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

// Auto-initialize database tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS candidates (
    id TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    city TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    pdf_path TEXT DEFAULT '',
    raw_text TEXT DEFAULT '',
    created_at INTEGER,
    updated_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS educations (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    school TEXT DEFAULT '',
    major TEXT DEFAULT '',
    degree TEXT DEFAULT '',
    graduation_date TEXT DEFAULT '',
    "order" INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS experiences (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    company TEXT DEFAULT '',
    position TEXT DEFAULT '',
    start_date TEXT DEFAULT '',
    end_date TEXT DEFAULT '',
    description TEXT DEFAULT '',
    "order" INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    name TEXT DEFAULT '',
    tech_stack TEXT DEFAULT '[]',
    role TEXT DEFAULT '',
    highlights TEXT DEFAULT '',
    "order" INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS skills (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    skills TEXT DEFAULT '[]'
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    required_skills TEXT DEFAULT '[]',
    preferred_skills TEXT DEFAULT '[]',
    is_active INTEGER DEFAULT 1,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    overall_score REAL DEFAULT 0,
    skill_match REAL DEFAULT 0,
    experience_match REAL DEFAULT 0,
    education_match REAL DEFAULT 0,
    ai_comment TEXT DEFAULT '',
    created_at INTEGER,
    UNIQUE(candidate_id, job_id)
  );

  CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);
  CREATE INDEX IF NOT EXISTS idx_candidates_created ON candidates(created_at);
  CREATE UNIQUE INDEX IF NOT EXISTS candidate_job_idx ON scores(candidate_id, job_id);
`);

export const db = drizzle(sqlite, { schema });

export { sqlite };
