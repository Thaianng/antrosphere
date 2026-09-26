-- Where someone was born (a city from the atlas's list, with its coordinates), so their star map can start from it.
ALTER TABLE birthdays ADD COLUMN place TEXT;
ALTER TABLE birthdays ADD COLUMN lat REAL;
ALTER TABLE birthdays ADD COLUMN lon REAL;
