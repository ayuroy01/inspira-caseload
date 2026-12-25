-- CreateEnum
CREATE TYPE "ActivityKind" AS ENUM ('ARTISTIC', 'HEALTH_ADVOCACY', 'VOLUNTEER_CLINICAL', 'VOLUNTEER_OTHER', 'CONFERENCE', 'EXTRACURRICULAR', 'HOBBY', 'HONOR', 'ATHLETICS', 'LEADERSHIP', 'MILITARY', 'OTHER', 'PAID_CLINICAL', 'PAID_OTHER', 'SHADOWING', 'PRESENTATION', 'PUBLICATION', 'RESEARCH', 'TEACHING');

-- CreateEnum
CREATE TYPE "ApplicationStep" AS ENUM ('COURSEWORK', 'ACTIVITIES', 'SCHOOL_LIST', 'LETTERS', 'TRANSCRIPT');

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "stepsDone" "ApplicationStep"[];

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "contact" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "dates" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "feedback" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "hoursToCome" INTEGER,
ADD COLUMN     "kind" "ActivityKind" NOT NULL DEFAULT 'OTHER',
ADD COLUMN     "organization" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "receivedOn" DATE;

-- AlterTable
ALTER TABLE "Essay" ADD COLUMN     "deadlineId" TEXT,
ADD COLUMN     "receivedOn" DATE;

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "activityId" TEXT,
ADD COLUMN     "essayId" TEXT;

-- CreateTable
CREATE TABLE "EarlierDraft" (
    "id" TEXT NOT NULL,
    "essayId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "draft" TEXT NOT NULL,
    "feedback" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "EarlierDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EarlierDraft_essayId_number_key" ON "EarlierDraft"("essayId", "number");

-- CreateIndex
CREATE INDEX "Essay_deadlineId_idx" ON "Essay"("deadlineId");

-- CreateIndex
CREATE INDEX "Task_essayId_idx" ON "Task"("essayId");

-- CreateIndex
CREATE INDEX "Task_activityId_idx" ON "Task"("activityId");

-- AddForeignKey
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "Deadline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EarlierDraft" ADD CONSTRAINT "EarlierDraft_essayId_fkey" FOREIGN KEY ("essayId") REFERENCES "Essay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_essayId_fkey" FOREIGN KEY ("essayId") REFERENCES "Essay"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Rules Prisma's schema language can't express.

-- Drafts already waiting count from today.
UPDATE "Essay" SET "receivedOn" = CURRENT_DATE WHERE "status" = 'TO_REVIEW';

ALTER TABLE "Essay" ADD CONSTRAINT "Essay_waiting_since_a_day" CHECK (("status" = 'TO_REVIEW') = ("receivedOn" IS NOT NULL));

-- It covers drafts waiting to be read as well, so the old name said too little.
ALTER TABLE "Essay" RENAME CONSTRAINT "Essay_not_final_when_empty" TO "Essay_past_drafting_has_a_draft";

ALTER TABLE "EarlierDraft" ADD CONSTRAINT "EarlierDraft_number_positive" CHECK ("number" > 0);
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_hoursToCome_not_negative" CHECK ("hoursToCome" >= 0);
