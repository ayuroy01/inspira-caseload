# Caseload

A weekly review tool for medical school admissions counselors. One counselor
guides 30–40 applicants and has about 20 minutes a week to decide who needs
attention first. Caseload answers that, and says why.

> In progress. The foundation is in place; the caseload comes next.

All student data is fictional.

## Run it locally

You need Node 22 and Docker.

```sh
cp .env.example .env.local
npm install
npm run db:up
npm run dev
```

Open http://localhost:3000.

## Check it

| Command                             | What it checks                               |
| ----------------------------------- | -------------------------------------------- |
| `npm run lint`                      | Code style and accessibility rules           |
| `npm run typecheck`                 | Types                                        |
| `npm test`                          | Unit tests                                   |
| `npm run build && npm run test:e2e` | The real app in a browser, desktop and phone |

GitHub Actions runs all of these on every push.

## Built with

Next.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS, Vitest and Playwright.
Hosted on Vercel with a Neon database.
