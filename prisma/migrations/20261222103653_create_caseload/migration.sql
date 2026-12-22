-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('BUILDING_EXPERIENCE', 'MCAT_PREP', 'WRITING', 'APPLIED', 'INTERVIEWING', 'AWAITING_DECISIONS');

-- CreateEnum
CREATE TYPE "TargetDegree" AS ENUM ('MD', 'DO', 'MD_PHD');

-- CreateEnum
CREATE TYPE "ApplicantType" AS ENUM ('FIRST_TIME', 'REAPPLICANT');

-- CreateEnum
CREATE TYPE "FactField" AS ENUM ('GPA', 'MCAT_SCORE', 'MCAT_DATE', 'GRADUATION_DATE', 'CLINICAL_HOURS', 'RESEARCH_HOURS', 'VOLUNTEER_HOURS');

-- CreateEnum
CREATE TYPE "FactSource" AS ENUM ('INTAKE_FORM', 'SPREADSHEET', 'EMAIL', 'SESSION_NOTE', 'OFFICIAL_RECORD');

-- CreateEnum
CREATE TYPE "TaskKind" AS ENUM ('PERSONAL_STATEMENT', 'ACTIVITIES_LIST', 'LETTERS', 'SCHOOL_LIST', 'SECONDARY_ESSAY', 'MCAT_PLAN', 'TRANSCRIPT', 'OTHER');

-- CreateEnum
CREATE TYPE "DeadlineKind" AS ENUM ('MCAT', 'PRIMARY_APPLICATION', 'SECONDARY_APPLICATION', 'INTERVIEW', 'LETTERS', 'OTHER');

-- CreateEnum
CREATE TYPE "SessionKind" AS ENUM ('CHECK_IN', 'PLANNING', 'ESSAY_REVIEW', 'INTERVIEW_PREP');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "SchoolStatus" AS ENUM ('CONSIDERING', 'APPLIED', 'INTERVIEW', 'ACCEPTED', 'WAITLISTED', 'REJECTED');

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "preferredName" TEXT,
    "pronouns" TEXT,
    "homeState" TEXT,
    "currentStatus" TEXT,
    "school" TEXT,
    "degree" TEXT,
    "stage" "Stage" NOT NULL,
    "cycleYear" INTEGER,
    "applicantType" "ApplicantType",
    "targetDegrees" "TargetDegree"[],
    "specialties" TEXT[],
    "targetRegions" TEXT[],
    "leadership" TEXT,
    "awards" TEXT,
    "employment" TEXT,
    "goals" TEXT,
    "values" TEXT,
    "helpWanted" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fact" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "field" "FactField" NOT NULL,
    "rawText" TEXT NOT NULL,
    "source" "FactSource" NOT NULL,
    "recordedOn" DATE NOT NULL,
    "confirmedOn" DATE,

    CONSTRAINT "Fact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "deadlineId" TEXT,
    "kind" "TaskKind" NOT NULL,
    "title" TEXT NOT NULL,
    "dueOn" DATE,
    "dueNote" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deadline" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "kind" "DeadlineKind" NOT NULL,
    "title" TEXT NOT NULL,
    "dueOn" DATE NOT NULL,
    "isEstimated" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Deadline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "kind" "SessionKind" NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "weekOf" DATE NOT NULL,
    "note" TEXT,
    "snoozedUntil" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TargetSchool" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "SchoolStatus" NOT NULL DEFAULT 'CONSIDERING',

    CONSTRAINT "TargetSchool_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Student_stage_idx" ON "Student"("stage");

-- CreateIndex
CREATE INDEX "Student_lastName_firstName_idx" ON "Student"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "Fact_studentId_field_idx" ON "Fact"("studentId", "field");

-- CreateIndex
CREATE INDEX "Task_studentId_completedAt_idx" ON "Task"("studentId", "completedAt");

-- CreateIndex
CREATE INDEX "Task_deadlineId_idx" ON "Task"("deadlineId");

-- CreateIndex
CREATE INDEX "Deadline_studentId_dueOn_idx" ON "Deadline"("studentId", "dueOn");

-- CreateIndex
CREATE INDEX "Session_studentId_startsAt_idx" ON "Session"("studentId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Review_studentId_weekOf_key" ON "Review"("studentId", "weekOf");

-- CreateIndex
CREATE UNIQUE INDEX "TargetSchool_studentId_name_key" ON "TargetSchool"("studentId", "name");

-- AddForeignKey
ALTER TABLE "Fact" ADD CONSTRAINT "Fact_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "Deadline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deadline" ADD CONSTRAINT "Deadline_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TargetSchool" ADD CONSTRAINT "TargetSchool_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma's schema language can't express.

-- At most one confirmed value per student and field.
CREATE UNIQUE INDEX "Fact_one_confirmed_per_field" ON "Fact"("studentId", "field") WHERE "confirmedOn" IS NOT NULL;

-- Names and descriptions can be messy, but never blank.
ALTER TABLE "Student" ADD CONSTRAINT "Student_name_not_blank" CHECK (btrim("firstName") <> '' AND btrim("lastName") <> '');
ALTER TABLE "Fact" ADD CONSTRAINT "Fact_rawText_not_blank" CHECK (btrim("rawText") <> '');
ALTER TABLE "Task" ADD CONSTRAINT "Task_title_not_blank" CHECK (btrim("title") <> '');
ALTER TABLE "Deadline" ADD CONSTRAINT "Deadline_title_not_blank" CHECK (btrim("title") <> '');

ALTER TABLE "Student" ADD CONSTRAINT "Student_cycleYear_sensible" CHECK ("cycleYear" BETWEEN 2020 AND 2100);
ALTER TABLE "Review" ADD CONSTRAINT "Review_weekOf_is_monday" CHECK (EXTRACT(ISODOW FROM "weekOf") = 1);
