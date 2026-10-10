-- Browser-scoped random IDs are hashed by the Worker. One observation per day / page / action / target.
-- Deliberately separate from accounts: never joins birthdays, journal text, coordinates or AI questions.
CREATE TABLE usage_visitors (
  id TEXT NOT NULL,
  site TEXT NOT NULL CHECK (site IN ('atlas', 'calendar')),
  first_day TEXT NOT NULL,
  PRIMARY KEY (id, site)
);
CREATE TABLE usage_days (
  visitor_id TEXT NOT NULL,
  site TEXT NOT NULL,
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  event TEXT NOT NULL,
  target TEXT NOT NULL,
  PRIMARY KEY (visitor_id, site, day, page, event, target)
);
CREATE INDEX usage_days_date ON usage_days(day, site);
