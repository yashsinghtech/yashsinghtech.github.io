CREATE TABLE IF NOT EXISTS rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  service TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_status TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'none',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_submissions_fingerprint_created
  ON contact_submissions(fingerprint, created_at);
