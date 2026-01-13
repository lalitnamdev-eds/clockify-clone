-- Proper Tags Implementation
CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_workspace_name ON tags(workspace_id, LOWER(name));
CREATE INDEX IF NOT EXISTS idx_tags_workspace ON tags(workspace_id);

-- Many-to-Many Junction Table
CREATE TABLE IF NOT EXISTS time_entry_tags (
  time_entry_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (time_entry_id, tag_id),
  FOREIGN KEY (time_entry_id) REFERENCES time_entries(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_time_entry_tags_entry ON time_entry_tags(time_entry_id);
CREATE INDEX IF NOT EXISTS idx_time_entry_tags_tag ON time_entry_tags(tag_id);
