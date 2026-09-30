-- How the day felt, 1 (very bad) to 5 (very good), set with a journal page or on its own (the text may then be empty).
-- Used only for the account's own "Test it yourself": its moods set against the almanac, the Moon and its card of the day.
ALTER TABLE journal ADD COLUMN mood INTEGER;
