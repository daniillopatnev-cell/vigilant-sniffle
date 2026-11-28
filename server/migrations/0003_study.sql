-- Конспекты мастеров: биография своими словами в учебном виде (пишет ИИ по фактам из Википедии и Wikidata)
CREATE TABLE IF NOT EXISTS study (
  q       TEXT NOT NULL,          -- номер в Wikidata
  lang    TEXT NOT NULL,          -- ru, uk, en
  data    TEXT NOT NULL,          -- {lead, life:[{y,t}], look, remember:[…]}
  model   TEXT,
  created INTEGER NOT NULL,
  PRIMARY KEY (q, lang)
);
