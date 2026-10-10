-- The part of an AI reading a follow-up question is about ("Hỏi về phần này"), when it was asked from one; NULL otherwise.
ALTER TABLE ai_questions ADD COLUMN section TEXT;
CREATE TABLE feedback (
  day TEXT NOT NULL,
  version TEXT NOT NULL,
  source TEXT NOT NULL,
  part TEXT NOT NULL,
  kind TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, version, source, part, kind)
);
