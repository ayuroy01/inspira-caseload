# Caseload

A weekly review tool for medical school admissions counselors. One counselor
guides 30–40 applicants and has about 20 minutes a week to decide who needs
attention first. Caseload answers that, and says why.

> In progress. The data is in place; the weekly review screen comes next.

All student data is fictional.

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

## Messy data

Student details come from forms, emails, a spreadsheet and session notes, so
they are often missing, out of date or contradictory. Each one is stored in the
writer's own words with its source and date, and never overwritten.

- **Which value is used:** the one the counselor confirmed, otherwise the newest
  one that can be read.
- **When sources disagree:** both are kept and the field is marked as a conflict.
- **When the text is unclear:** "sometime in spring" stays as written. The app
  doesn't guess.

The logic is in `src/lib/facts`. The 36 demo students are in `src/server/demo`,
with dates counted from today so the demo never goes stale.

## Built with

Next.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS, Vitest and Playwright.
Hosted on Vercel with a Neon database.
