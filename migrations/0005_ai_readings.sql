-- AI birth-chart readings, kept in the account: the birth they were made for (name, date and time, time zone, place),
-- the language, the model's text, and where the request is in the queue (queued → running → done, or failed).
-- The requests are served oldest first; failed ones don't count towards the daily limit.
DROP TABLE IF EXISTS ai_readings; -- an earlier draft of this migration kept only timestamps
CREATE TABLE ai_readings (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  birth TEXT NOT NULL,
  lang TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  text TEXT,
  created INTEGER NOT NULL,
  done INTEGER
);
CREATE INDEX ai_readings_user ON ai_readings(user_id, created);
CREATE INDEX ai_readings_queue ON ai_readings(status, id);
