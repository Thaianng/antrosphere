-- One rolling account quota for every AI reading and follow-up; deleting content does not refund a call.
CREATE TABLE ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  status TEXT NOT NULL
);
CREATE INDEX ai_usage_user ON ai_usage(user_id, created);
ALTER TABLE ai_readings ADD COLUMN usage_id INTEGER;
ALTER TABLE ai_questions ADD COLUMN usage_id INTEGER;

INSERT INTO ai_usage (id, user_id, created, status) SELECT id, user_id, created, status FROM ai_readings;
UPDATE ai_readings SET usage_id = id;
UPDATE ai_questions SET usage_id = id + (SELECT COALESCE(MAX(id), 0) FROM ai_usage);
INSERT INTO ai_usage (id, user_id, created, status) SELECT usage_id, user_id, created, status FROM ai_questions;

CREATE TRIGGER ai_readings_usage AFTER INSERT ON ai_readings BEGIN
  INSERT INTO ai_usage (user_id, created, status) VALUES (NEW.user_id, NEW.created, NEW.status);
  UPDATE ai_readings SET usage_id = last_insert_rowid() WHERE id = NEW.id;
END;
CREATE TRIGGER ai_questions_usage AFTER INSERT ON ai_questions BEGIN
  INSERT INTO ai_usage (user_id, created, status) VALUES (NEW.user_id, NEW.created, NEW.status);
  UPDATE ai_questions SET usage_id = last_insert_rowid() WHERE id = NEW.id;
END;
CREATE TRIGGER ai_readings_usage_status AFTER UPDATE OF status ON ai_readings BEGIN
  UPDATE ai_usage SET status = NEW.status WHERE id = NEW.usage_id;
END;
CREATE TRIGGER ai_questions_usage_status AFTER UPDATE OF status ON ai_questions BEGIN
  UPDATE ai_usage SET status = NEW.status WHERE id = NEW.usage_id;
END;
