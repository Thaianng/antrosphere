-- The reflection journal on the Atlas Calendar: one entry a day for each account, the Vietnamese date it is for
-- ('YYYY-MM-DD') and its text. Only its owner reads it; it is sent to the language model only when they ask for a look
-- back at a month. Deleted with the account.
CREATE TABLE journal (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  text TEXT NOT NULL,
  updated INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
