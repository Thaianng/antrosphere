-- Star maps saved on the calendar: only the parameters (title, moment, place, style); the picture is redrawn from them.
CREATE TABLE star_maps (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX star_maps_user ON star_maps(user_id);
