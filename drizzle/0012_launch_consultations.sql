CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY NOT NULL,
  request_key TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  group_name TEXT NOT NULL DEFAULT '',
  desired_date TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  quantity INTEGER,
  configuration_json TEXT,
  commercial_json TEXT,
  product_json TEXT,
  logo_key TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','proposal','closed')),
  privacy_version TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS consultations_status_created ON consultations(status, created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS notification_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  consultation_id TEXT NOT NULL UNIQUE REFERENCES consultations(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  first_attempt_at INTEGER,
  next_attempt_at INTEGER NOT NULL,
  lease_until INTEGER NOT NULL DEFAULT 0,
  lease_token TEXT,
  last_error TEXT,
  sent_at INTEGER
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS shared_designs (
  token TEXT PRIMARY KEY NOT NULL,
  revoke_hash TEXT NOT NULL,
  configuration_json TEXT NOT NULL,
  product_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS shared_designs_expiry ON shared_designs(expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS launch_rate_limits (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL
);
