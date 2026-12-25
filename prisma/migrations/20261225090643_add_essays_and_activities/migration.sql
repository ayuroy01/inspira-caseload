-- CreateEnum
CREATE TYPE "EssayKind" AS ENUM ('PERSONAL', 'SCHOOL');

-- CreateEnum
CREATE TYPE "EssayStatus" AS ENUM ('DRAFTING', 'TO_REVIEW', 'FINAL');

-- CreateTable
CREATE TABLE "Essay" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "kind" "EssayKind" NOT NULL,
    "title" TEXT NOT NULL,
    "maxLength" INTEGER,
    "status" "EssayStatus" NOT NULL DEFAULT 'DRAFTING',
    "draft" TEXT NOT NULL DEFAULT '',
    "feedback" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "Essay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "hours" INTEGER,
    "description" TEXT NOT NULL DEFAULT '',
    "isMostMeaningful" BOOLEAN NOT NULL DEFAULT false,
    "meaning" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Essay_studentId_idx" ON "Essay"("studentId");

-- CreateIndex
CREATE INDEX "Activity_studentId_idx" ON "Activity"("studentId");

-- AddForeignKey
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma's schema language can't express.

-- AMCAS has a single personal essay.
CREATE UNIQUE INDEX "Essay_one_personal_per_student" ON "Essay"("studentId") WHERE "kind" = 'PERSONAL';

ALTER TABLE "Essay" ADD CONSTRAINT "Essay_title_not_blank" CHECK (btrim("title") <> '');
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_maxLength_positive" CHECK ("maxLength" > 0);
ALTER TABLE "Essay" ADD CONSTRAINT "Essay_not_final_when_empty" CHECK ("status" = 'DRAFTING' OR btrim("draft") <> '');
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_title_not_blank" CHECK (btrim("title") <> '');
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_hours_not_negative" CHECK ("hours" >= 0);
