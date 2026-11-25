-- Таблицы базы Folio (Cloudflare D1). Применяется командой: npm run db:remote (или db:local для проверки на своём компьютере)
CREATE TABLE IF NOT EXISTS users (
  id      TEXT PRIMARY KEY,
  email   TEXT NOT NULL UNIQUE,
  salt    TEXT NOT NULL,
  hash    TEXT NOT NULL,          -- SHA-256(salt + ключ из браузера); сам пароль на сервер не попадает
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token   TEXT PRIMARY KEY,       -- SHA-256 от токена из cookie
  user_id TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS docs (
  user_id TEXT PRIMARY KEY,       -- вся коллекция пользователя одним JSON: страницы, нотатки, чаты, история
  data    TEXT NOT NULL,
  updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS usage (
  user_id TEXT NOT NULL,          -- "*" — счётчик всего сайта
  day     TEXT NOT NULL,
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS attempts (
  k  TEXT NOT NULL,               -- почта, с которой пытались войти
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS attempts_k ON attempts(k, ts);
