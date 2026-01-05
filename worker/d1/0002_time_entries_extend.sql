-- Extend time_entries with tags and is_billable
ALTER TABLE time_entries ADD COLUMN tags TEXT; -- JSON array string
ALTER TABLE time_entries ADD COLUMN is_billable INTEGER DEFAULT 1; -- 0/1

-- Workspace settings for required fields
CREATE TABLE IF NOT EXISTS workspace_settings (
  workspace_id TEXT PRIMARY KEY,
  require_project INTEGER DEFAULT 0,
  require_tag INTEGER DEFAULT 0,
  require_description INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
);


