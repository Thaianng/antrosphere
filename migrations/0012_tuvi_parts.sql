-- The part of an AI reading a follow-up question is about ("Hỏi về phần này"), when it was asked from one; NULL otherwise.
ALTER TABLE ai_questions ADD COLUMN section TEXT;

-- What readers say about each part of a Tử Vi reading (useful / unclear / not me), as counts only: by day, the text's
-- version, its source (the written basic overview or the AI reading) and the part. Nothing about who or which chart.
CREATE TABLE feedback (
  day TEXT NOT NULL,
  version TEXT NOT NULL,
  source TEXT NOT NULL,
  part TEXT NOT NULL,
  kind TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, version, source, part, kind)
);
