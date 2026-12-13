CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  owner TEXT NOT NULL,
  name TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  cost REAL NOT NULL CHECK (cost >= 0),
  gift REAL NOT NULL CHECK (gift >= 0),
  UNIQUE (owner, name)
);
