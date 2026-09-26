-- AI birth-chart readings: only when each was made, to limit how many a user asks for per day. The text isn't kept.
CREATE TABLE ai_readings (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at INTEGER NOT NULL
);
CREATE INDEX ai_readings_user ON ai_readings(user_id, at);
