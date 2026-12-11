/*
  Warnings:

  - A unique constraint covering the columns `[userId,sessionKey]` on the table `WorkoutLog` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "WorkoutLog_sessionKey_key";

-- CreateIndex
CREATE INDEX "WorkoutLog_userId_startedAt_idx" ON "WorkoutLog"("userId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutLog_userId_sessionKey_key" ON "WorkoutLog"("userId", "sessionKey");
