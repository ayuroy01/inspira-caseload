# Walkthrough

A guided tour of Caseload: what it does, how it works inside, and what it's
built with. The [README](../README.md) is the short version.

1. [The problem](#1-the-problem)
2. [The features](#2-the-features)
3. [How it works](#3-how-it-works)
4. [How it decides who comes first](#4-how-it-decides-who-comes-first)
5. [How it handles messy data](#5-how-it-handles-messy-data)
6. [What is stored](#6-what-is-stored)
7. [The endpoints](#7-the-endpoints)
8. [Everything it's built with](#8-everything-its-built-with)
9. [How it's tested](#9-how-its-tested)
10. [How it's kept safe](#10-how-its-kept-safe)
11. [From a change to the live site](#11-from-a-change-to-the-live-site)
12. [How to add a feature](#12-how-to-add-a-feature)

## 1. The problem

An admissions counselor guides 30–40 applicants, each at a different stage.
About 20 minutes a week goes to working out where everyone stands and who needs
help first, mostly from memory and a spreadsheet. Things get missed.

Caseload does that sorting before the counselor arrives. They open it, see who
comes first and why, deal with it, and move to the next student.

## 2. The features

### This week

![This week on a computer and a phone](this-week.png)

The home page, and where the 20 minutes are spent.

| Feature        | What it does                                                                 |
| -------------- | ---------------------------------------------------------------------------- |
| Drafts to read | Names everyone whose essay or activity is waiting, and opens it in one click |
| Three groups   | Needs you now, keep an eye on, on track. Most pressing first                 |
| A reason       | Says why in plain words, such as "MCAT test day is in 6 days"                |
| A next step    | One main button that fits the reason, such as "Book a practice interview"    |
| Mark reviewed  | Ticks the student off for this week. The next one opens by itself            |
| Book a session | Saves a session, with the right type already chosen                          |
| Tasks          | Add one, tick it off, or agree a new date                                    |
| Add a note     | Kept with this week's review                                                 |
| Snooze         | Hides a student for a while. They return early if something new turns urgent |
| Undo           | Offered after each of these                                                  |

![Booking a practice interview](book-a-session.png)

Code: [`src/components/week`](../src/components/week)

### All students

![All students](all-students.png)

The whole caseload in one table: stage, how far the application is, group,
reason, next deadline, tasks owed, last session and next session. Search by name, filter by stage, or sort by
longest since a session. Click anywhere on a line to open that student.

Code: [`src/components/students`](../src/components/students)

### A student's page

![A student's page](student-page.png)

Everything known about one student: tasks, deadlines, past and upcoming sessions
with notes, schools, profile and goals. "Numbers and dates" shows where each
value came from and when. If two sources disagree, both are shown and the
counselor picks.

Code: [`src/components/student`](../src/components/student)

### A student's application

![A student's application](application.png)

One page for the writing side, opened from "Essays and activities" on the
student's page.

| Part             | What it does                                                                       |
| ---------------- | ---------------------------------------------------------------------------------- |
| Ready to submit? | What AMCAS needs first, then what can come later, such as letters                  |
| Essays           | Read each draft, leave feedback, and see its length, due date and whose turn it is |
| What changed     | Marks the words added and removed since the last draft                             |
| Earlier drafts   | The last five, each with the feedback it got                                       |
| Activities       | Names what AMCAS still needs, and hours that don't match the profile               |
| Spread           | Hours by side: clinical, volunteering, research, leading and teaching              |

An essay goes back and forth between two people. So does an activity:

```mermaid
flowchart LR
  S[With the student] -->|Add the next draft| C[Waiting for you to read]
  C -->|Give feedback| S
  C -->|Mark it final| F[Final]
```

- **A draft that waits too long** moves the student up in This week, and "Read
  the draft" leads straight to it. Leaving feedback hands it back to the student.
- **Tasks keep up by themselves.** Feedback comes with a day for the next draft,
  which becomes a task. When the draft comes in, that task is ticked off. The
  message says which one, and undo brings it back.
- **"Looks good"** waves an activity through in one click, since most of the 15
  only need a nod.
- **Copy feedback** puts it on the clipboard, because students don't sign in here.
- **Each of the 19 AMCAS experience types** comes with its own questions to ask.
  For research: "What was the question, in one plain sentence?"
- **Only the counselor can say** the coursework, activities, school list, letters
  and transcripts are ready. Until then it says "Not known" rather than guessing.
- **Once the main application is in,** the checklist shows school essays instead.
- **Closing a form with unsaved words** asks first.

The limits come from the
[2027 AMCAS guide](https://students-residents.aamc.org/media/11616/download), and
the experience types from the
[2027 application workbook](https://students-residents.aamc.org/media/13376/download).
Both sit in one file, [`amcas.ts`](../src/lib/application/amcas.ts).

Code: [`src/components/application`](../src/components/application), with the
checks in [`src/lib/application`](../src/lib/application)

### Everywhere

- **Phones** get the same features in one column with large buttons.
- **Dark mode** is one click and is remembered.
- **Keyboards and screen readers** work throughout.
- **Reset the demo now**, at the bottom of each page, restores the sample data.

## 3. How it works

```mermaid
flowchart TD
  C([Counselor]) -->|opens a page or taps a button| S[Screens<br>Next.js + React]
  S -->|asks for a change| E[Endpoints<br>check the input with zod]
  E --> P[Prisma]
  P <--> D[(PostgreSQL)]
  P -->|student records| F[Messy facts<br>pick a value, notice conflicts]
  F --> R[Rules<br>reasons and next steps]
  R -->|ordered list| S
```

### Showing a page

1. The server loads the students and their records in one go
   ([`caseload.ts`](../src/server/caseload/caseload.ts)).
2. [`snapshot.ts`](../src/server/caseload/snapshot.ts) turns the database rows
   into plain data.
3. The rules look at each student and return reasons.
4. The page is built on the server and arrives ready to read.

The order is never stored. It's worked out on each visit, so it can't be out of
date.

### Saving a change

```mermaid
sequenceDiagram
  actor C as Counselor
  participant S as Screen
  participant E as Endpoint
  participant D as Database
  C->>S: Taps "Add it"
  S->>E: Task title and date
  E->>E: Is this valid?
  E->>D: Save the task
  D-->>S: Saved, with its id
  S->>D: Load the page's data again
  D-->>S: New order and reasons
  S-->>C: "Task added." Undo?
```

Every button uses the same helper,
[`action-provider.tsx`](../src/components/ui/action-provider.tsx). It sends the
request, refreshes the page, shows the message and offers undo. Undo is just the
opposite request. If it fails, the message stays and offers to try again.

Changes to one student's application take turns, so two open tabs can't both take
the last free place.

## 4. How it decides who comes first

Eight rules each look for one problem. The
[README has the table](../README.md#who-needs-attention-first) with every cutoff.

- One serious reason puts a student in "needs you now".
- Three smaller reasons together do too.
- No reasons means "on track".
- Too little information is a reason of its own, so an empty record never looks
  fine.

Inside a group, the nearest deadline comes first, then the most reasons, then
the longest since a session.

| File                                                 | What's in it                         |
| ---------------------------------------------------- | ------------------------------------ |
| [`rules.ts`](../src/lib/priority/rules.ts)           | One function per rule                |
| [`thresholds.ts`](../src/lib/priority/thresholds.ts) | Every number, in one place           |
| [`prioritize.ts`](../src/lib/priority/prioritize.ts) | Combines the reasons, sets the order |

The rules know nothing about the database or the screens. Data goes in, reasons
come out. That makes them quick to test and easy to add to.

## 5. How it handles messy data

A GPA might come from a form, a spreadsheet and an email, and they may not match.
So each value is stored as a **fact**: the original words, the source and the
date. Nothing is overwritten.

```mermaid
flowchart TD
  A[All facts for one field] --> B{Did the counselor<br>confirm one?}
  B -->|yes| C[Use it]
  B -->|no| D{Can any be read?}
  D -->|yes| E[Use the newest]
  D -->|no| F[Keep the words, don't guess]
  C --> G{Does another<br>source disagree?}
  E --> G
  G -->|yes| H[Show both and ask]
  G -->|no| I[Show it]
```

| Student          | What's messy                                    | What the app does                            |
| ---------------- | ----------------------------------------------- | -------------------------------------------- |
| Mei-Ling Zhao    | GPA is 3.8 on a form and 3.52 on the transcript | Shows both and asks which is right           |
| Ethan            | MCAT date is "sometime in spring"               | Keeps the words and suggests settling a date |
| Nathaniel Brooks | Almost nothing on file                          | Says there isn't enough to judge             |

A newer note from the same source counts as an update, not a conflict. Hours that
grow over time are normal, but hours that shrink are flagged. "3.7ish" agrees
with 3.73.

Code: [`src/lib/facts`](../src/lib/facts)

## 6. What is stored

```mermaid
erDiagram
  Student ||--o{ Fact : "has"
  Student ||--o{ Task : "owes"
  Student ||--o{ Deadline : "faces"
  Student ||--o{ Session : "attends"
  Student ||--o{ Review : "gets weekly"
  Student ||--o{ TargetSchool : "aims for"
  Student ||--o{ Essay : "writes"
  Student ||--o{ Activity : "lists"
  Deadline |o--o{ Task : "needs"
  Deadline |o--o{ Essay : "needs"
  Essay |o--o{ Task : "asks for"
  Activity |o--o{ Task : "asks for"
  Essay ||--o{ EarlierDraft : "replaced"
```

| Table          | What it holds                                                          |
| -------------- | ---------------------------------------------------------------------- |
| `Student`      | Name, stage, school, goals and other simple details, and what's ready  |
| `Fact`         | Details that arrive messy: GPA, MCAT, hours, graduation date           |
| `Task`         | Something the student owes the counselor                               |
| `Deadline`     | A date set by someone else, such as a school                           |
| `Session`      | Past and upcoming sessions, with notes                                 |
| `Review`       | The counselor's weekly tick, note and snooze. One per student per week |
| `TargetSchool` | Schools on the student's list, and where each application stands       |
| `Essay`        | One draft, its limit, feedback, where it stands and when it arrived    |
| `EarlierDraft` | A draft that a newer one replaced, with the feedback it got            |
| `Activity`     | One AMCAS entry: type, dates, place, contact, hours, text and feedback |

Tasks and essays can point to the deadline they feed. That's how the app can say
"due in 7 days, 1 essay with the student" instead of only "due in 7 days". A task
can also point to the essay or activity it asks for, so it knows when it's done.

Schema: [`prisma/schema.prisma`](../prisma/schema.prisma)

## 7. The endpoints

| Request                               | What it does                           |
| ------------------------------------- | -------------------------------------- |
| `GET /api/students`                   | The list, with search, filter and sort |
| `GET /api/students/:id`               | One student                            |
| `POST /api/students/:id/sessions`     | Book a session                         |
| `PATCH /api/sessions/:id`             | Say whether it happened, add notes     |
| `DELETE /api/sessions/:id`            | Cancel a booking                       |
| `POST /api/students/:id/tasks`        | Add a task                             |
| `PATCH /api/tasks/:id`                | Tick off a task or move its date       |
| `DELETE /api/tasks/:id`               | Take back an open task                 |
| `PATCH /api/deadlines/:id`            | Mark a deadline done                   |
| `PATCH /api/facts/:id`                | Confirm which value is right           |
| `PUT /api/students/:id/review`        | Mark reviewed, add a note or snooze    |
| `DELETE /api/students/:id/review`     | Put the student back on the list       |
| `POST /api/students/:id/essays`       | Add an essay                           |
| `PUT /api/essays/:id`                 | Save a draft, feedback or status       |
| `DELETE /api/essays/:id`              | Remove an essay                        |
| `POST /api/students/:id/activities`   | Add an activity                        |
| `PUT /api/activities/:id`             | Save an activity                       |
| `DELETE /api/activities/:id`          | Remove an activity                     |
| `PATCH /api/students/:id/application` | Mark letters or another part ready     |
| `POST /api/demo/reset`                | Restore the sample data                |
| `GET /api/health`                     | Is the app running?                    |

They all answer the same way: `{ data }` when it works, or
`{ error: { code, message } }` when it doesn't. Only the health check is simpler,
because monitoring tools read it.

Code: [`src/app/api`](../src/app/api), with the shared wrapper in
[`src/server/api.ts`](../src/server/api.ts)

## 8. Everything it's built with

### The app

| Tool                      | What it is                      | Why it's here                                                |
| ------------------------- | ------------------------------- | ------------------------------------------------------------ |
| **TypeScript 6**          | JavaScript with types           | Catches mistakes before the code runs. Strict mode is on     |
| **Next.js 16**            | Web framework                   | Screens and server in one project, pages built on the server |
| **React 19**              | Library for building interfaces | Small reusable pieces, such as a button or a student card    |
| **Tailwind CSS 4**        | Styling                         | Styles sit next to the markup. Colors are defined once       |
| **PostgreSQL 18**         | Database                        | The records are connected, which suits tables                |
| **Prisma 7**              | Typed access to the database    | A wrong field name fails before the app runs                 |
| **zod 4**                 | Input checking                  | Every endpoint checks what it receives                       |
| **Lexend, Source Sans 3** | Fonts                           | Easy to read, and served from the app itself                 |

### Checking it

| Tool                    | What it's for                                           |
| ----------------------- | ------------------------------------------------------- |
| **Vitest**              | Tests for the rules, messy data, dates and database     |
| **Playwright**          | Clicks through the real app, on desktop and phone sizes |
| **axe**                 | Finds accessibility problems, in light and dark mode    |
| **ESLint and Prettier** | Code problems and consistent formatting                 |

### Running it

| Tool               | What it's for                                          |
| ------------------ | ------------------------------------------------------ |
| **Docker**         | A local database that starts with one command          |
| **GitHub Actions** | Runs every check on every push                         |
| **Vercel**         | Hosts the app and runs the nightly demo reset          |
| **Neon**           | Hosts the live database, in the same region as the app |

## 9. How it's tested

| Kind     | Tests | What they cover                                                         |
| -------- | ----- | ----------------------------------------------------------------------- |
| Unit     | 214   | Each rule at its exact cutoff, reading messy text, dates and time zones |
| Database | 62    | Saving, undoing, and refusing what shouldn't be saved                   |
| Browser  | 132   | The real app on a desktop and a phone, including accessibility          |

Cutoffs are tested on both sides. If a rule changes at 7 days, there's a test for
day 7 and one for day 8.

## 10. How it's kept safe

There's no login because this is an open demo with made-up students. Anyone can
type into it, so:

- Every endpoint checks its input and limits its size.
- Text from visitors is always shown as text, never run as code.
- A content security policy lets the browser run only this app's scripts.
- Prisma sends values separately from commands, which prevents SQL injection.
- Passwords stay on the server, outside the repository.
- Error details go to the server log. Visitors get a plain message.
- Dependencies are checked for known problems on every push.

Real student records would need accounts first.

## 11. From a change to the live site

```mermaid
flowchart TD
  A[Change on a branch] --> B[Pull request]
  B --> C[GitHub Actions<br>format, lint, types, tests]
  B --> D[Vercel preview]
  C --> E[Merge to main]
  D --> E
  E --> F[Vercel updates the database<br>and publishes]
```

## 12. How to add a feature

Most features follow the same path. "Add a task" is a good example to read:

| Step                         | Where                                                                                                           |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1. Say what input is allowed | `addTaskSchema` in [`requests.ts`](../src/lib/requests.ts)                                                      |
| 2. Write the change          | `addTask` in [`task-changes.ts`](../src/server/caseload/task-changes.ts)                                        |
| 3. Give it an address        | [`tasks/route.ts`](../src/app/api/students/%5Bid%5D/tasks/route.ts)                                             |
| 4. Build the form            | [`add-task-form.tsx`](../src/components/week/add-task-form.tsx)                                                 |
| 5. Put it on the screen      | [`add-task-button.tsx`](../src/components/week/add-task-button.tsx)                                             |
| 6. Test it                   | [`actions.test.ts`](../tests/db/actions.test.ts), [`weekly-review.spec.ts`](../tests/e2e/weekly-review.spec.ts) |

If it needs new information, start with the schema and run `npm run db:migrate`.

A **new rule** is shorter: write one function in
[`rules.ts`](../src/lib/priority/rules.ts), add it to the list, and test it. The
screens pick it up by themselves.
