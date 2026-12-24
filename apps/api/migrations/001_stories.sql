BEGIN;
CREATE SCHEMA IF NOT EXISTS short_news;
REVOKE ALL ON SCHEMA short_news FROM PUBLIC;
CREATE TABLE IF NOT EXISTS short_news.stories (
  id text PRIMARY KEY,
  published_at timestamptz NOT NULL,
  topics text[] NOT NULL,
  story jsonb NOT NULL
);
ALTER TABLE short_news.stories ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS stories_by_date ON short_news.stories (published_at DESC, id);
COMMIT;
