-- Extend for timer/manual modes
ALTER TABLE time_entries ADD COLUMN task_id TEXT;
ALTER TABLE time_entries ADD COLUMN source TEXT; -- 'timer' | 'manual'
ALTER TABLE time_entries ADD COLUMN duration_seconds INTEGER DEFAULT 0;

-- Useful index
CREATE INDEX IF NOT EXISTS idx_time_entries_user_start ON time_entries(user_id, start_time);


