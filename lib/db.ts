import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'hireboard.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(dbPath);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    initializeSchema(_db);
  }
  return _db;
}

function initializeSchema(db: Database.Database) {
  db.exec(`
    -- Users table (replaces Supabase auth.users)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Organizations table
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Organization members (users with roles)
    CREATE TABLE IF NOT EXISTS org_members (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      user_id TEXT,
      role TEXT NOT NULL DEFAULT 'reviewer' CHECK (role IN ('admin', 'hiring_manager', 'reviewer')),
      email TEXT NOT NULL,
      full_name TEXT,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
      invited_at TEXT DEFAULT (datetime('now')),
      joined_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(organization_id, user_id),
      UNIQUE(organization_id, email)
    );

    -- Job openings
    CREATE TABLE IF NOT EXISTS job_openings (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- Candidates
    CREATE TABLE IF NOT EXISTS candidates (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      job_opening_id TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      current_stage TEXT NOT NULL DEFAULT 'applied'
        CHECK (current_stage IN ('applied', 'screening', 'interview', 'offer', 'rejected')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (job_opening_id) REFERENCES job_openings(id) ON DELETE CASCADE
    );

    -- Candidate reviews (ratings from reviewers)
    CREATE TABLE IF NOT EXISTS candidate_reviews (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL,
      reviewer_id TEXT NOT NULL,
      rating INTEGER CHECK (rating >= 1 AND rating <= 5),
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE(candidate_id, reviewer_id)
    );

    -- Stage transitions (audit trail for pipeline moves)
    CREATE TABLE IF NOT EXISTS stage_transitions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      candidate_id TEXT NOT NULL,
      from_stage TEXT,
      to_stage TEXT NOT NULL,
      transitioned_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      FOREIGN KEY (transitioned_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- Activity logs (comprehensive audit trail)
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      candidate_id TEXT,
      actor_id TEXT,
      action_type TEXT NOT NULL
        CHECK (action_type IN ('stage_transition', 'review_added', 'review_updated', 'resume_uploaded', 'candidate_created')),
      action_details TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- Indices
    CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON org_members(organization_id);
    CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON org_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_org_members_email ON org_members(email);
    CREATE INDEX IF NOT EXISTS idx_job_openings_org_id ON job_openings(organization_id);
    CREATE INDEX IF NOT EXISTS idx_candidates_org_id ON candidates(organization_id);
    CREATE INDEX IF NOT EXISTS idx_candidates_job_id ON candidates(job_opening_id);
    CREATE INDEX IF NOT EXISTS idx_candidates_stage ON candidates(current_stage);
    CREATE INDEX IF NOT EXISTS idx_candidate_reviews_candidate_id ON candidate_reviews(candidate_id);
    CREATE INDEX IF NOT EXISTS idx_candidate_reviews_reviewer_id ON candidate_reviews(reviewer_id);
    CREATE INDEX IF NOT EXISTS idx_stage_transitions_candidate_id ON stage_transitions(candidate_id);
    CREATE INDEX IF NOT EXISTS idx_stage_transitions_org_id ON stage_transitions(organization_id);
    CREATE INDEX IF NOT EXISTS idx_activity_logs_org_id ON activity_logs(organization_id);
    CREATE INDEX IF NOT EXISTS idx_activity_logs_candidate_id ON activity_logs(candidate_id);
  `);
}
