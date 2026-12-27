BEGIN;
-- Leave unknown historical import times null, so they fall back to publication order.
ALTER TABLE short_news.stories ADD COLUMN IF NOT EXISTS imported_at timestamptz;
ALTER TABLE short_news.stories ALTER COLUMN imported_at SET DEFAULT clock_timestamp();
CREATE INDEX IF NOT EXISTS stories_by_import ON short_news.stories (imported_at DESC NULLS LAST, published_at DESC, id);
COMMIT;
