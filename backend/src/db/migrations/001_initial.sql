CREATE TABLE IF NOT EXISTS appointments (
 id TEXT PRIMARY KEY, client_name TEXT NOT NULL, phone_e164 TEXT NOT NULL, appointment_at_utc TEXT NOT NULL,
 concept TEXT NOT NULL, deposit_amount REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending',
 reminder_sent_at_utc TEXT, reminder_lock_until_utc TEXT, reminder_attempts INTEGER NOT NULL DEFAULT 0,
 last_reminder_error TEXT, confirmed_at_utc TEXT, reschedule_requested_at_utc TEXT, client_last_reply TEXT,
 created_at_utc TEXT NOT NULL, updated_at_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_appointments_status_date ON appointments(status, appointment_at_utc);
CREATE INDEX IF NOT EXISTS idx_appointments_phone_status_date ON appointments(phone_e164, status, appointment_at_utc);
CREATE TABLE IF NOT EXISTS webhook_events (
 id TEXT PRIMARY KEY, provider TEXT NOT NULL, provider_message_id TEXT NOT NULL UNIQUE, from_phone_e164 TEXT NOT NULL,
 raw_payload TEXT NOT NULL, parsed_intent TEXT, appointment_id TEXT, processed_at_utc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS message_logs (
 id TEXT PRIMARY KEY, appointment_id TEXT, direction TEXT NOT NULL, message_type TEXT NOT NULL, status TEXT NOT NULL,
 provider_message_id TEXT, error_detail TEXT, created_at_utc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at_utc TEXT NOT NULL);
