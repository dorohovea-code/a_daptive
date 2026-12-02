-- Convert Item.tags from text[] to jsonb for SQLite-portable local tooling
ALTER TABLE "Item" ALTER COLUMN "tags" DROP DEFAULT;
ALTER TABLE "Item" ALTER COLUMN "tags" TYPE JSONB USING to_jsonb("tags");
ALTER TABLE "Item" ALTER COLUMN "tags" SET DEFAULT '[]'::jsonb;
