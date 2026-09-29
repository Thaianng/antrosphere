-- The account's own profile: one saved birthday marked as the person themself (at most one per account), and a gender
-- for any birthday (Tử Vi and the Eight Mansions need it). Every tool starts from the profile.
ALTER TABLE birthdays ADD COLUMN gender TEXT;
ALTER TABLE birthdays ADD COLUMN self INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX birthdays_self ON birthdays(user_id) WHERE self = 1;
