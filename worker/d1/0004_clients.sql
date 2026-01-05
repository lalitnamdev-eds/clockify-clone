-- Clients and linking to projects
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
);
CREATE INDEX IF NOT EXISTS idx_clients_workspace ON clients(workspace_id);

ALTER TABLE projects ADD COLUMN client_id TEXT;
-- keep existing color column


