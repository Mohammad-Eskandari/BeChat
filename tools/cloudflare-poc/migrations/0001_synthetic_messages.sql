CREATE TABLE synthetic_messages (
  sequence INTEGER PRIMARY KEY,
  room INTEGER NOT NULL DEFAULT 1 CHECK (room = 1),
  author TEXT NOT NULL CHECK (author IN ('demo-a', 'demo-b')),
  operation_id TEXT NOT NULL CHECK (
    length(operation_id) BETWEEN 1 AND 48 AND
    operation_id NOT GLOB '*[^a-z0-9-]*'
  ),
  fixture TEXT NOT NULL CHECK (fixture IN ('fixture-hello', 'fixture-ack', 'fixture-reconnect')),
  UNIQUE (author, operation_id)
) STRICT;
