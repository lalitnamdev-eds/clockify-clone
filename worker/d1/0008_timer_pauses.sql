CREATE TABLE IF NOT EXISTS time_entry_pauses (
  id TEXT PRIMARY KEY,
  time_entry_id TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (time_entry_id) REFERENCES time_entries(id)
);
CREATE INDEX IF NOT EXISTS idx_pauses_entry ON time_entry_pauses(time_entry_id);

ALTER TABLE time_entries ADD COLUMN break_duration INTEGER DEFAULT 0;


