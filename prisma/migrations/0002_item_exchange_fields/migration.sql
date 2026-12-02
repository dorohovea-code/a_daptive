-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "key" TEXT,
ADD COLUMN     "explanation" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "timeLimitSec" INTEGER,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE UNIQUE INDEX "Item_key_key" ON "Item"("key");
