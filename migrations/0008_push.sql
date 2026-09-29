-- Web push subscriptions for the morning note on the Atlas Calendar: the push service's endpoint (the pushes carry no
-- payload, so no keys are kept), the language to write in, and whose it is. Deleted with the account, or when the push
-- service says the subscription is gone.
CREATE TABLE push_subs (
  endpoint TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX push_subs_user ON push_subs(user_id);
