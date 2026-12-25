# Caseload

A weekly review tool for medical school admissions counselors. One counselor
guides 30–40 applicants and has about 20 minutes a week to decide who needs
attention first. Caseload answers that, and says why.

**Live demo: https://inspira-caseload.vercel.app** (no login)

**[Full walkthrough](docs/WALKTHROUGH.md):** every feature, how it works inside,
and everything it's built with.

![The weekly review on a computer and a phone](docs/this-week.png)

All student data is fictional. The demo is shared, so other visitors' changes
show up. "Reset the demo now" at the bottom of every page starts it fresh, and
it resets itself every night.

## What it does

- **This week** sorts everyone into three groups: needs you now, keep an eye on,
  and on track. Each student comes with the reason in plain words and one
  suggested next step: book a session, see what's missing, or settle a detail.
- **Mark reviewed, add a note or snooze** a student, and watch the week's
  progress. Every one of these can be undone.
- **A student's page** has their tasks, deadlines, sessions and numbers, and
  asks "which is right?" when two sources disagree.
- **An application page** for each student, for essays, AMCAS activities and
  what's left before submitting. See what changed since the last draft, answer
  it, and say when the next one is due. That becomes a task, which ticks itself
  off when the draft comes in. "This week" lists what's waiting to be read.
- **Add a task** when a student owes you something new, tick it off, or move its
  date.
- **All students** shows everyone's stage, how far their application is, next
  deadline, tasks owed and sessions in one table. It can be searched, filtered
  and sorted. Click anywhere on a line to open the student.
- **Dark mode** is one click in the top bar, and is remembered.

## Who needs attention first

Eight small rules each look for one kind of problem. A rule gives a reason, a
next step and one of two levels.

| Rule                                     | Needs you now           | Keep an eye on         |
| ---------------------------------------- | ----------------------- | ---------------------- |
| Deadline with unfinished work            | Passed, or in 7 days    | In 21 days             |
| Interview with no practice interview     | In 14 days              | In 21 days             |
| Draft waiting for you to read            | 14 days                 | 7 days                 |
| Late task                                | Over 7 days late        | 1 to 7 days late       |
| No session lately, and nothing booked    | 6 weeks                 | 3 weeks                |
| No MCAT score, and no workable test date | Applications in 90 days | Applications in a year |
| Sources disagree about a detail          |                         | Always                 |
| Two or more basics missing               |                         | Always                 |

The most serious reason decides the group, and three smaller reasons together
count as a serious one. Inside a group, the nearest deadline comes first.

There is no score. "Personal essay, draft 2: 12 days late" tells a counselor what
to do. "Risk: 73" doesn't, and if it's wrong, nobody can see why.

A snoozed student comes back early if a new urgent reason appears.

The rules are plain functions in
[`src/lib/priority/rules.ts`](src/lib/priority/rules.ts), and every number is in
[`thresholds.ts`](src/lib/priority/thresholds.ts). To add a rule, write one
function and add it to the list. The screens need no changes.

## Messy data

Student details come from forms, emails, a spreadsheet and session notes, so
they are often missing, out of date or contradictory. Each one is stored in the
writer's own words with its source and date, and never overwritten.

- **Which value is used:** the one the counselor confirmed, otherwise the newest
  one that can be read.
- **When sources disagree:** both are shown, and the counselor picks.
- **When the text is unclear:** "sometime in spring" stays as written. The app
  doesn't guess.
- **When too little is known:** the student is never shown as on track.

The logic is in [`src/lib/facts`](src/lib/facts). The 36 demo students are in
[`src/server/demo`](src/server/demo), with dates counted from today so the demo
stays current.

## Design decisions

The counselor has 20 minutes, so:

- **A list, not a dashboard.** Charts need interpreting. A list says who's next.
- **The reason is in the list.** Urgent students stand out before anything is
  opened.
- **One student at a time.** On a computer, the list stays on the left and the
  open student on the right, with one main button. Finish one and the next opens.
- **Undo instead of "are you sure?"** It's faster, and mistakes cost nothing.
- **Progress is saved.** An interrupted review picks up where it stopped.
- **Few screens.** One sharp weekly review beats many shallow features.
- **The counselor gives the feedback.** The app checks limits, hours and gaps. It
  never judges the writing.
- **Everyday words.** Color never carries meaning on its own.
- **Phones get the same features** in one column, with large buttons.

## How it's built

Next.js and React, TypeScript, PostgreSQL with Prisma, Tailwind CSS, Vitest and
Playwright. Hosted on Vercel with a Neon database.

| Folder           | What's there                                                    |
| ---------------- | --------------------------------------------------------------- |
| `src/app`        | Pages and REST endpoints                                        |
| `src/components` | The interface                                                   |
| `src/lib`        | Rules, messy-data handling and dates. No database, easy to test |
| `src/server`     | Database reads, changes and demo data                           |
| `prisma`         | Schema, migrations and seed script                              |
| `tests`          | Unit, database and browser tests                                |

Every endpoint checks its input with zod and answers `{ data }` or
`{ error: { code, message } }`. Pages carry a content security policy, so the
browser runs only this app's own scripts.

## Run it locally

You need Node 22 and Docker.

```sh
cp .env.example .env.local
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000.

## Check it

| Command                             | What it checks                               |
| ----------------------------------- | -------------------------------------------- |
| `npm run lint`                      | Code style and accessibility rules           |
| `npm run typecheck`                 | Types                                        |
| `npm test`                          | Unit tests                                   |
| `npm run test:db`                   | Database rules, in a separate test database  |
| `npm run build && npm run test:e2e` | The real app in a browser, desktop and phone |

GitHub Actions runs all of these on every push.

## Known limitations

- **No login, one counselor.** Right for an open demo. Real student records
  would need accounts first.
- **The cutoffs are informed guesses.** They need testing with real counselors.
- **Profiles can't be edited, and deadlines can't be added.** The app covers the
  weekly review, not data entry.
- **Students can't log in.** The counselor pastes in drafts and activities.
- **The application checks follow AMCAS**, which most MD programs use. DO, Texas
  and MD/PhD applications have extra or different rules.
- **The five drafts before the current one are kept.** Older ones go.
- **In browsers from before 2026,** going back leaves an open form without
  asking. Closing it, reloading the page and closing the tab all ask first.
- **Booking only saves the session here.** It doesn't message the student, and
  cancelling works through Undo, right after booking.
- **Two people editing at once:** the last change wins.
- **The whole caseload is ranked on every visit.** That's quick for one
  counselor's list, but thousands of students would need stored results.

## Next

Editing profiles, adding deadlines and importing a spreadsheet. Then optional AI
suggestions on activity descriptions, which the counselor could use or ignore.
They would never affect who comes first.
