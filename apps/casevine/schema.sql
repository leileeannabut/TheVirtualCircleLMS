-- Virtual Circle CASE CIRCLE: the D1 tables the code does not create by itself.
-- Every other table (calendar, time, drills, intake, live view, Drive ...) is created on first use.
-- Run once on a new database:  npx wrangler d1 execute tvc-casevine-db --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT, mi TEXT, last_name TEXT, suffix TEXT, email TEXT,
    user_type TEXT, batch_id TEXT, username TEXT UNIQUE, password TEXT, status TEXT,
    training_start_date TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS case_repository (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id TEXT, client_name TEXT, phase TEXT, is_draft INTEGER,
    owner_username TEXT, owner_batch_id TEXT, submitted_by TEXT, submitted_by_batch TEXT, submitted_at TEXT,
    content TEXT, med_total TEXT, content_bytes INTEGER, created_at TEXT, updated_at TEXT,
    date_of_loss TEXT, sol_bar TEXT, sol_litigation TEXT, complaint_filed TEXT, discovery_cutoff TEXT, trial_date TEXT
);
CREATE INDEX IF NOT EXISTS idx_case_repository_owner ON case_repository (owner_username);
CREATE TABLE IF NOT EXISTS case_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_repository_id INTEGER, trainee_username TEXT, case_id TEXT, client_name TEXT, training_day INTEGER,
    automated_findings TEXT, changed_sections TEXT, ai_review TEXT, ai_review_status TEXT, ai_reviewed_at TEXT,
    trainer_comment TEXT, trainer_username TEXT, comment_updated_at TEXT, created_at TEXT DEFAULT (datetime('now')),
    UNIQUE (case_repository_id, training_day)
);
CREATE TABLE IF NOT EXISTS heartbeats (
    username TEXT PRIMARY KEY, full_name TEXT, batch_id TEXT, user_type TEXT, current_case TEXT, last_seen TEXT
);
CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_username TEXT, actor_batch TEXT, action TEXT, details TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT, bg_color TEXT, image TEXT, duration_seconds INTEGER, start_at TEXT, stopped INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS announcements (id INTEGER PRIMARY KEY, text TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS site_state (id INTEGER PRIMARY KEY, paused INTEGER, locked INTEGER, locked_by_batch TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS pings (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT, target TEXT, by TEXT, fired_at TEXT);
INSERT OR IGNORE INTO site_state (id, paused, locked, locked_by_batch, updated_at) VALUES (1, 0, 0, NULL, datetime('now'));
INSERT OR IGNORE INTO announcements (id, text, updated_at) VALUES (1, 'Welcome to the Virtual Circle Training Interface.', datetime('now'));

-- A revoked username, never given out again (functions/_utils.js tombstoneUser)
CREATE TABLE IF NOT EXISTS deleted_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_type TEXT, batch_id TEXT, email TEXT, full_name TEXT,
    deleted_by TEXT, deleted_at TEXT NOT NULL
);
-- The next Case ID, and each case's print number
CREATE TABLE IF NOT EXISTS case_id_counter (id INTEGER PRIMARY KEY CHECK (id = 1), value INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO case_id_counter (id, value) VALUES (1, 0);
CREATE TABLE IF NOT EXISTS print_sequence_counter (case_id TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0);
-- Every save of a case (Case Logs > See Previous Versions), and the older case log
CREATE TABLE IF NOT EXISTS case_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, case_repository_id INTEGER NOT NULL, case_id TEXT, client_name TEXT, phase TEXT, is_draft INTEGER,
    content TEXT NOT NULL, med_total TEXT, saved_by TEXT, saved_by_batch TEXT, saved_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_case_versions_repo ON case_versions(case_repository_id, saved_at DESC);
CREATE TABLE IF NOT EXISTS cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, batch_id TEXT, case_id TEXT, client_name TEXT, phase TEXT, med_total TEXT, reason TEXT, updated_at TEXT
);
