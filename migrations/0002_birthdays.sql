-- Birthdays saved on the sky calendar (the user's own and people they add).
CREATE TABLE birthdays (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT,
  created INTEGER NOT NULL
);
CREATE INDEX birthdays_user ON birthdays(user_id);
