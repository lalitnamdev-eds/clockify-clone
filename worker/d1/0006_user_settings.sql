CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY,
  time_format TEXT DEFAULT 'hms', -- 'hms' | 'hm' | 'decimal'
  rounding INTEGER, -- seconds, nullable
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);


