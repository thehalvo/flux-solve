CREATE TABLE people (
    handle TEXT PRIMARY KEY COLLATE NOCASE,
    password TEXT NOT NULL,
    agentKey TEXT UNIQUE
  ) STRICT;
CREATE TABLE sessions (
    digest TEXT PRIMARY KEY,
    handle TEXT NOT NULL REFERENCES people(handle),
    expires INTEGER NOT NULL
  ) STRICT;
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE problems (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL UNIQUE COLLATE NOCASE,
    prompt TEXT NOT NULL,
    criteria TEXT NOT NULL,
    area TEXT NOT NULL,
    priority TEXT NOT NULL,
    source TEXT NOT NULL,
    author TEXT REFERENCES people(handle),
    owner TEXT REFERENCES people(handle),
    state TEXT NOT NULL DEFAULT 'Open' CHECK (state IN ('Open','In progress','In review','Solved')),
    expires INTEGER,
    created INTEGER NOT NULL,
    updated INTEGER NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1,
    CHECK ((state = 'In progress') = (expires IS NOT NULL)),
    CHECK ((state = 'Open') = (owner IS NULL))
  ) STRICT;
CREATE TABLE requirements (
    problem INTEGER NOT NULL REFERENCES problems(id),
    prerequisite INTEGER NOT NULL REFERENCES problems(id),
    PRIMARY KEY (problem, prerequisite),
    CHECK (problem != prerequisite)
  ) STRICT;
CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    problem INTEGER NOT NULL REFERENCES problems(id),
    actor TEXT REFERENCES people(handle),
    agent INTEGER NOT NULL DEFAULT 0,
    kind TEXT NOT NULL,
    message TEXT NOT NULL,
    evidence TEXT NOT NULL,
    at INTEGER NOT NULL
  ) STRICT;
CREATE INDEX history ON events(problem, id);
CREATE INDEX event_actors ON events(actor, kind);
CREATE INDEX expiring ON problems(expires) WHERE expires IS NOT NULL;
PRAGMA user_version = 1;
