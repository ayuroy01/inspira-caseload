-- CreateEnum
CREATE TYPE "ActivityKind" AS ENUM ('CLINICAL', 'RESEARCH', 'VOLUNTEERING', 'LEADERSHIP', 'WORK', 'AWARD', 'OTHER');

-- CreateEnum
CREATE TYPE "ApplicationStep" AS ENUM ('SCHOOL_LIST', 'LETTERS', 'TRANSCRIPT');

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "stepsDone" "ApplicationStep"[];

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "feedback" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "kind" "ActivityKind" NOT NULL DEFAULT 'OTHER';

-- AlterTable
ALTER TABLE "Essay" ADD COLUMN     "deadlineId" TEXT,
ADD COLUMN     "receivedOn" DATE;

-- CreateIndex
CREATE INDEX "Essay_deadlineId_idx" ON "Essay"("deadlineId");

-- AddForeignKey
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "Deadline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Rules Prisma's schema language can't express.

-- Drafts already waiting count from today.
UPDATE "Essay" SET "receivedOn" = CURRENT_DATE WHERE "status" = 'TO_REVIEW';

ALTER TABLE "Essay" ADD CONSTRAINT "Essay_waiting_since_a_day" CHECK (("status" = 'TO_REVIEW') = ("receivedOn" IS NOT NULL));
