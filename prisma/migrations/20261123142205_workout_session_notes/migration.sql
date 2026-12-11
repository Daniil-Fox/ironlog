/*
  Warnings:

  - A unique constraint covering the columns `[sessionKey]` on the table `WorkoutLog` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `sessionKey` to the `WorkoutLog` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "SetLog" ADD COLUMN     "exerciseNote" TEXT,
ADD COLUMN     "exerciseOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "WorkoutLog" ADD COLUMN     "note" TEXT,
ADD COLUMN     "sessionKey" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutLog_sessionKey_key" ON "WorkoutLog"("sessionKey");
