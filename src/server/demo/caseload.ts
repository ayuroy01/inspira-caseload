import type { Prisma } from "@/generated/prisma/client";
import { addDays, fromIsoDate, type IsoDate } from "@/lib/dates";
import { AMCAS } from "@/lib/application/amcas";
import { DEMO_APPLICATIONS } from "./applications";
import { demoCalendar } from "./calendar";
import { demoStudents } from "./students";
import type { DemoDeadline, DemoEssay, DemoSession, DemoTask } from "./types";

/** Every row of the demo caseload, ready to insert table by table. */
export function buildDemoCaseload(today: IsoDate) {
  const rows = {
    students: [] as Prisma.StudentCreateManyInput[],
    facts: [] as Prisma.FactCreateManyInput[],
    deadlines: [] as Prisma.DeadlineCreateManyInput[],
    tasks: [] as Prisma.TaskCreateManyInput[],
    sessions: [] as Prisma.SessionCreateManyInput[],
    targetSchools: [] as Prisma.TargetSchoolCreateManyInput[],
    essays: [] as Prisma.EssayCreateManyInput[],
    earlierDrafts: [] as Prisma.EarlierDraftCreateManyInput[],
    activities: [] as Prisma.ActivityCreateManyInput[],
  };
  const day = (offset: number) => fromIsoDate(addDays(today, offset));
  const optionalDay = (offset?: number) =>
    offset === undefined ? null : day(offset);

  const deadlineIdOf = (studentId: string, title: string) => {
    const found = rows.deadlines.find(
      (row) => row.studentId === studentId && row.title === title,
    );
    if (!found) throw new Error(`${studentId} has no deadline "${title}"`);
    return found.id;
  };

  const calendar = demoCalendar(today);
  for (const demo of demoStudents(calendar)) {
    const { facts, deadlines, tasks, sessions, schools, ...profile } = demo;
    // Readable and the same after every reset, so links keep working.
    const studentId = slug(`${demo.firstName} ${demo.lastName}`);
    rows.students.push({ id: studentId, ...profile });

    facts?.forEach((fact, index) =>
      rows.facts.push({
        id: `${studentId}-fact-${index + 1}`,
        studentId,
        field: fact.field,
        rawText: fact.text,
        source: fact.source,
        recordedOn: day(fact.day),
        confirmedOn: optionalDay(fact.confirmedDay),
      }),
    );

    const addTask = (task: DemoTask, deadlineId?: string, essayId?: string) =>
      rows.tasks.push({
        id: `${studentId}-task-${rows.tasks.length + 1}`,
        studentId,
        deadlineId,
        essayId,
        kind: task.kind,
        title: task.title,
        dueOn: optionalDay(task.due),
        dueNote: task.dueNote,
        completedAt: optionalDay(task.doneDay),
      });

    deadlines?.forEach((deadline, index) => {
      const id = `${studentId}-deadline-${index + 1}`;
      rows.deadlines.push({
        id,
        studentId,
        kind: deadline.kind,
        title: deadline.title,
        dueOn: deadlineDay(deadline, today),
        isEstimated: deadline.isEstimated,
        completedAt: optionalDay(deadline.doneDay),
      });
      deadline.tasks?.forEach((task) => addTask(task, id));
    });
    tasks?.forEach((task) => addTask(task));

    sessions?.forEach((session, index) =>
      rows.sessions.push({
        id: `${studentId}-session-${index + 1}`,
        studentId,
        kind: session.kind,
        status: session.status,
        startsAt: sessionStart(session, today, index),
        notes: session.notes,
      }),
    );

    for (const [status, names] of Object.entries(schools ?? {})) {
      for (const name of names) {
        rows.targetSchools.push({
          id: `${studentId}-${slug(name)}`,
          studentId,
          name,
          status: status as Prisma.TargetSchoolCreateManyInput["status"],
        });
      }
    }

    const addEarlierDrafts = (essayId: string, demo: DemoEssay) =>
      demo.earlierDrafts?.forEach((earlier, index) =>
        rows.earlierDrafts.push({
          id: `${essayId}-draft-${index + 1}`,
          essayId,
          number: index + 1,
          ...earlier,
        }),
      );

    /** The same task as the app adds when a next draft gets a date. */
    const askForNext = (
      essay: { id: string; kind: "PERSONAL" | "SCHOOL"; title: string },
      { nextDueDay, earlierDrafts }: DemoEssay,
      deadlineId?: string,
    ) => {
      if (nextDueDay === undefined) return;
      const number = (earlierDrafts?.length ?? 0) + 2;
      addTask(
        {
          kind:
            essay.kind === "PERSONAL"
              ? "PERSONAL_STATEMENT"
              : "SECONDARY_ESSAY",
          title: `${essay.title}, draft ${number}`,
          due: nextDueDay,
        },
        deadlineId,
        essay.id,
      );
    };

    const application = DEMO_APPLICATIONS[studentId];
    if (application?.personalEssay) {
      const { receivedDay, nextDueDay, earlierDrafts, ...essay } =
        application.personalEssay;
      const about = {
        id: `${studentId}-personal-essay`,
        kind: "PERSONAL",
        title: "Personal essay",
      } as const;
      addEarlierDrafts(about.id, { earlierDrafts });
      rows.essays.push({
        ...about,
        studentId,
        maxLength: AMCAS.personalEssay,
        receivedOn: optionalDay(receivedDay),
        ...essay,
      });
      askForNext(about, { nextDueDay, earlierDrafts });
    }
    application?.schoolEssays?.forEach((entry, index) => {
      const { receivedDay, nextDueDay, earlierDrafts, deadline, ...essay } =
        entry;
      const id = `${studentId}-essay-${index + 1}`;
      const deadlineId = deadline && deadlineIdOf(studentId, deadline);
      addEarlierDrafts(id, { earlierDrafts });
      rows.essays.push({
        id,
        studentId,
        kind: "SCHOOL",
        deadlineId,
        receivedOn: optionalDay(receivedDay),
        ...essay,
      });
      askForNext(
        { id, kind: "SCHOOL", title: essay.title },
        { nextDueDay, earlierDrafts },
        deadlineId,
      );
    });
    application?.activities?.forEach((entry, index) => {
      const { months, receivedDay, ...activity } = entry;
      rows.activities.push({
        id: `${studentId}-activity-${index + 1}`,
        studentId,
        dates: months && calendar.monthsBetween(...months),
        isMostMeaningful: activity.meaning !== undefined,
        receivedOn: optionalDay(receivedDay),
        ...activity,
      });
    });
  }
  return rows;
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Interviews happen on weekdays. Other deadlines can fall on any day. */
function deadlineDay({ kind, due }: DemoDeadline, today: IsoDate): Date {
  if (typeof due !== "number") return fromIsoDate(due);
  return kind === "INTERVIEW"
    ? weekday(due, today)
    : fromIsoDate(addDays(today, due));
}

/** Weekends move further away from today, never across it. */
function weekday(offset: number, today: IsoDate): Date {
  const step = offset < 0 ? -1 : 1;
  let date = addDays(today, offset);
  while ([0, 6].includes(fromIsoDate(date).getUTCDay())) {
    date = addDays(date, step);
  }
  return fromIsoDate(date);
}

/** Weekdays, between noon and late afternoon on the US East Coast. */
function sessionStart(
  session: DemoSession,
  today: IsoDate,
  index: number,
): Date {
  const date = weekday(session.day, today);
  const slot = (Math.abs(session.day) + index) % 5;
  date.setUTCHours(17 + slot, slot % 2 === 0 ? 0 : 30);
  return date;
}
