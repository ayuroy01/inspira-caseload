import type { PrismaClient } from "@/generated/prisma/client";
import type { IsoDate } from "@/lib/dates";
import { buildDemoCaseload } from "./caseload";

/** Replaces everything with a fresh demo caseload. All or nothing. */
export async function resetDemoData(db: PrismaClient, today: IsoDate) {
  const rows = buildDemoCaseload(today);
  await db.$transaction([
    // Two resets at once take turns. Reading carries on as normal.
    db.$executeRaw`LOCK TABLE "Student" IN EXCLUSIVE MODE`,
    // Everything else belongs to a student and is deleted with them.
    db.student.deleteMany(),
    db.student.createMany({ data: rows.students }),
    db.fact.createMany({ data: rows.facts }),
    db.deadline.createMany({ data: rows.deadlines }),
    db.task.createMany({ data: rows.tasks }),
    db.session.createMany({ data: rows.sessions }),
    db.targetSchool.createMany({ data: rows.targetSchools }),
    db.essay.createMany({ data: rows.essays }),
    db.earlierDraft.createMany({ data: rows.earlierDrafts }),
    db.activity.createMany({ data: rows.activities }),
  ]);
  return { students: rows.students.length };
}
