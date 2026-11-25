-- Общая база страниц мастеров: собирается из Wikidata и Википедии один раз и дальше отдаётся всем мгновенно
CREATE TABLE IF NOT EXISTS masters (
  q       TEXT NOT NULL,          -- номер в Wikidata, например Q45682
  lang    TEXT NOT NULL,          -- ru, uk, en
  data    TEXT NOT NULL,          -- готовая страница (JSON): биография, произведения, факты, источники
  updated INTEGER NOT NULL,
  PRIMARY KEY (q, lang)
);
CREATE TABLE IF NOT EXISTS names (
  k       TEXT PRIMARY KEY,       -- "язык:имя" как его ввели в поиске
  q       TEXT,                   -- найденный номер в Wikidata (NULL — не нашли)
  disc    TEXT,
  updated INTEGER NOT NULL
);
