-- Follow-up questions on a finished AI reading (up to five each): the question as typed, the model's answer, and where it
-- is in the same queue as the readings (queued → running → done, or failed). Deleted with their reading.
CREATE TABLE ai_questions (
  id INTEGER PRIMARY KEY,
  reading_id INTEGER NOT NULL REFERENCES ai_readings(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  answer TEXT,
  created INTEGER NOT NULL,
  done INTEGER
);
CREATE INDEX ai_questions_reading ON ai_questions(reading_id, id);
CREATE INDEX ai_questions_queue ON ai_questions(status, created);
