# volve.

**Know where every job application stands.** volve. tracks your applications from your inbox, tells you when to follow up and who to contact, and gives you AI help that uses your real search, not generic advice.

Built for people searching after a layoff, especially those moving into product, analyst and operations roles.

> Portfolio project by **Vibhav Desai**: product management, UX/UI design and full-stack web development in one case study.
> **Live demo:** _add your Vercel link here_ · **Figma:** [Design system & prototype](https://www.figma.com/design/6h2txhDgPMumF8wF0XtmOy)

![Dashboard](docs/screenshots/dashboard.png)

## Features (Release 1)

| Area | What it does |
| --- | --- |
| **Inbox + AI email reading** | Paste or forward an application email. Claude extracts company, role, sender and status, with a confidence score. Unsure results go to a review queue instead of changing anything. |
| **My Applications** | One list with an 11-status dropdown, search, filters, sorting and a full status history (who changed what: you, AI or support). |
| **Follow-ups** | Reminders after 10 quiet days on active applications; snooze or dismiss. |
| **Recruiter contact + AI drafts** | See the recruiter and where the contact came from; get an AI-drafted follow-up you edit and send from your own email. Nothing is ever sent for you. |
| **Dashboard** | Totals, response rate, follow-ups due, status breakdown, recent activity and an AI "next best action". |
| **Jobs** | Fresh listings first (default: last 48 hours) with a simple match score against your target role. |
| **Mentors** | Near-peer and senior mentors who made your career move; request a session. |
| **AI Companion** | Chat that uses your own numbers and applications; shows crisis resources when distress appears. |
| **Settings & Privacy** | Consent switches, data export (JSON) and full account deletion. |
| **Admin console** | Review queue for low-confidence emails, North Star and AI metrics, in-app UX feedback. |

## Tech stack

- **Front end:** React 18 + Vite 5, plain CSS with design tokens (no UI library), hash router.
- **Data:** JSON seed files in `src/data/`, saved per browser with `localStorage` through one store (`src/lib/store.jsx`).
- **AI:** Vercel serverless functions in `/api` calling the Anthropic Messages API (Claude). If no key is set, the app uses built-in rules and templates, so the demo always works.
- **Quality:** Node's built-in test runner (`npm test`), GitHub Actions CI, WCAG 2.1 AA colour contrast.

```
browser (React) ──POST /api/classify ──▶ Vercel function ──▶ Claude
        │            /api/draft                 │ validates JSON, status allow-list,
        │            /api/companion             │ input limits, rate limit
        └── fallback: src/lib/parser.js + templates if the call fails
```

### Why not MongoDB + Express yet?
Release 1 is a single-user demo with minimal data, so a database adds cost and operations work without benefit. All reads and writes go through `src/lib/store.jsx`; in Phase 2 those functions call an Express + MongoDB Atlas API without changing any screen. See `docs/ARCHITECTURE.md`.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173 (AI uses fallbacks)
npm test           # unit tests
npm run build      # production build in dist/
```

To try live AI locally: `npm i -g vercel`, copy `.env.example` to `.env.local`, add `ANTHROPIC_API_KEY`, then run `vercel dev`.

## Deploy on Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo. Defaults work (Vite, `npm run build`, `dist`).
3. Optional: add `ANTHROPIC_API_KEY` under **Settings → Environment Variables** to switch on live AI, then redeploy.

## Project structure

```
api/                serverless functions: classify, draft, companion, health (+ _lib/anthropic.js)
src/components/     Layout, modals, badges, shared UI
src/pages/          one file per screen
src/lib/            store, business rules, email parser, AI client, router, dates
src/data/           seed JSON (fictional companies and people)
src/styles/         tokens.css (design tokens) and app.css
tests/              unit tests (node:test)
docs/               architecture notes and screenshots
```

## Product docs

Problem statement, PRD, user stories, UX/UI spec, technical design, QA plan, diagrams (context, use case, BPMN, ERD) and the release guide live in the project workbook.

## Notes
- All companies, people and jobs in the sample data are fictional (`.example` domains).
- Demo accounts and data stay in the browser; passwords are never stored or sent.

## License
MIT
