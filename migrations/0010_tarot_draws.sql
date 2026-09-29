-- Tarot spreads drawn on the Atlas Calendar while signed in, so they can be looked back on: the spread, the question
-- (may be empty) and the cards as JSON [[card 0–77, reversed], …]. The latest 200 of each account are kept; deleted with
-- the account.
CREATE TABLE tarot_draws (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  spread TEXT NOT NULL,
  question TEXT NOT NULL,
  cards TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX tarot_draws_user ON tarot_draws(user_id, created);
