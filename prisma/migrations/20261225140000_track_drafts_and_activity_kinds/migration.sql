-- CreateEnum
CREATE TYPE "ActivityKind" AS ENUM ('CLINICAL', 'RESEARCH', 'VOLUNTEERING', 'LEADERSHIP', 'WORK', 'AWARD', 'OTHER');

-- CreateEnum
CREATE TYPE "ApplicationStep" AS ENUM ('COURSEWORK', 'ACTIVITIES', 'SCHOOL_LIST', 'LETTERS', 'TRANSCRIPT');

-- AlterTable
ALTER TABLE "Student" ADD COLUMN     "stepsDone" "ApplicationStep"[];

-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "feedback" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "kind" "ActivityKind" NOT NULL DEFAULT 'OTHER';

-- AlterTable
ALTER TABLE "Essay" ADD COLUMN     "deadlineId" TEXT,
ADD COLUMN     "receivedOn" DATE;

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

-- AddForeignKey
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "Deadline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EarlierDraft" ADD CONSTRAINT "EarlierDraft_essayId_fkey" FOREIGN KEY ("essayId") REFERENCES "Essay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma's schema language can't express.

-- Drafts already waiting count from today.
UPDATE "Essay" SET "receivedOn" = CURRENT_DATE WHERE "status" = 'TO_REVIEW';

ALTER TABLE "Essay" ADD CONSTRAINT "Essay_waiting_since_a_day" CHECK (("status" = 'TO_REVIEW') = ("receivedOn" IS NOT NULL));

-- It covers drafts waiting to be read as well, so the old name said too little.
ALTER TABLE "Essay" RENAME CONSTRAINT "Essay_not_final_when_empty" TO "Essay_past_drafting_has_a_draft";

ALTER TABLE "EarlierDraft" ADD CONSTRAINT "EarlierDraft_number_positive" CHECK ("number" > 0);
