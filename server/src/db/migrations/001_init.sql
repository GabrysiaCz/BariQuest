CREATE TABLE teams (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  motto       TEXT,
  color       TEXT NOT NULL
);

CREATE TABLE pois (
  id          TEXT PRIMARY KEY,
  position    INTEGER NOT NULL DEFAULT 0,
  name        TEXT NOT NULL,
  short_name  TEXT NOT NULL,
  category    TEXT,
  era         TEXT,
  lat         REAL NOT NULL,
  lng         REAL NOT NULL,
  radius      INTEGER NOT NULL DEFAULT 100,
  points      INTEGER NOT NULL,
  badge_id    TEXT NOT NULL UNIQUE,
  -- story, funFact, quiz, badge
  content     TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE players (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  team_id       TEXT NOT NULL REFERENCES teams(id),
  is_demo       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  last_seen_at  TEXT NOT NULL
);

CREATE INDEX idx_players_team ON players(team_id);

CREATE TABLE mission_completions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id        TEXT NOT NULL UNIQUE,
  player_id        TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  poi_id           TEXT NOT NULL REFERENCES pois(id),
  team_id          TEXT NOT NULL REFERENCES teams(id),
  correct          INTEGER NOT NULL,
  total            INTEGER NOT NULL,
  points           INTEGER NOT NULL,
  completed_at     TEXT NOT NULL,
  received_at      TEXT NOT NULL,
  lat              REAL,
  lng              REAL,
  accuracy_m       REAL,
  distance_m       REAL,
  location_source  TEXT,
  UNIQUE (player_id, poi_id)
);

CREATE INDEX idx_completions_team ON mission_completions(team_id);
CREATE INDEX idx_completions_poi ON mission_completions(poi_id, completed_at);

CREATE TABLE team_challenges (
  id            TEXT PRIMARY KEY,
  position      INTEGER NOT NULL DEFAULT 0,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('distinct_pois', 'perfect_quizzes', 'poi_visits', 'gathering')),
  target        INTEGER NOT NULL,
  poi_id        TEXT REFERENCES pois(id),
  window_min    INTEGER,
  bonus_points  INTEGER NOT NULL
);

CREATE TABLE team_challenge_completions (
  team_id       TEXT NOT NULL REFERENCES teams(id),
  challenge_id  TEXT NOT NULL REFERENCES team_challenges(id) ON DELETE CASCADE,
  completed_at  TEXT NOT NULL,
  PRIMARY KEY (team_id, challenge_id)
);

CREATE TABLE sync_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id    TEXT,
  received_at  TEXT NOT NULL,
  items        INTEGER NOT NULL,
  accepted     INTEGER NOT NULL DEFAULT 0,
  duplicates   INTEGER NOT NULL DEFAULT 0,
  conflicts    INTEGER NOT NULL DEFAULT 0,
  rejected     INTEGER NOT NULL DEFAULT 0
);
