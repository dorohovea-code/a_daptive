-- AlterTable
ALTER TABLE "Test" ADD COLUMN "timeLimitSec" INTEGER;

-- AlterTable
ALTER TABLE "Attempt" ADD COLUMN "activeItemId" TEXT,
ADD COLUMN "activeItemStartedAt" TIMESTAMP(3);
