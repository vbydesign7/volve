# volve.

**Know where every job application stands.** volve. tracks your applications from your inbox, tells you when to follow up and who to contact, and gives you AI help that uses your real search, not generic advice.

Built for people searching after a layoff, especially those moving into product, analyst and operations roles.

> Portfolio project by **Vibhav Desai**: product management, UX/UI design and full-stack web development in one case study.
> **Live demo:** _add your Vercel link here_ · **Figma:** [Design system & prototype](https://www.figma.com/design/6h2txhDgPMumF8wF0XtmOy)

![Dashboard](docs/screenshots/dashboard.png)

| Login: choose your account type | Knowledge base | Recruiter portal |
| --- | --- | --- |
| ![Login](docs/screenshots/login.png) | ![Knowledge base](docs/screenshots/knowledge-base.png) | ![Recruiter](docs/screenshots/recruiter.png) |

## Four separate portals

**Log in** opens one bold question, **"Are you a job seeker, mentor or recruiter?"**. Each answer leads to that account type's **own login page** (`#/login/seeker`, `#/login/mentor`, `#/login/recruiter`) and own sign-up. Staff use a separate page through the small **Admin access** link in the bottom-right corner (`#/admin-login`).

- **Every account has its own login and its own data.** Passwords are checked against a SHA-256 hash (never stored in plain text), and each job seeker's applications, emails and chats are kept apart. Sam never sees Alex's applications, even in the same browser.
- **Wrong door?** Logging in with a mentor account on the job-seeker page explains that and links to the mentor login.
- **Routes are guarded by role** (`src/lib/roles.js`): a job seeker can never open admin pages, an admin can't open job-seeker pages, and a signed-out visitor goes to the login page for the portal they tried to open.

| Demo account | Email | Password |
| --- | --- | --- |
| Job seeker | alex@example.com | volvedemo |
| Mentor | renee@mentors.example | volvedemo |
| Recruiter | marcus.bell@cedarfinancial.example | volvedemo |
| Admin | admin@volve.app | volvedemo |

| Role | Portal | What they can do |
| --- | --- | --- |
| Job seeker | `/app/*` | Home (welcome + encouragement), **Job tracker** (General + Master list), Mentorship group sessions, Mentorship, Network, Knowledge articles, Blog; tools: Inbox, Follow-ups, AI companion; settings & privacy. Track applications, Inbox, follow-ups, jobs, mentors, **Knowledge base**, AI companion, settings & privacy |
| Mentor | `/mentor/*` | Home, Requests (book a slot or decline kindly), Mentees, Calendar, Group sessions, Connections (private line with each mentee), profile, Impact, **video sessions** |
| Recruiter | `/recruiter/*` | Home, Candidate tracker (Board + Master list, Close the loop), Job posts, Talent search, Messages, Company page, Insights |
| Admin | `/admin*` | Review queue, metrics, UX feedback (staff only) |

Each login page also has a **Try the demo as a …** button. Actions flow between accounts in the same browser: a seeker's mentor request shows up in the mentor portal, the mentor's reply shows on the seeker's Mentors page, and a recruiter's status change or job post shows up for the seeker.

## Mentor portal

| Page | Route | What it does |
| --- | --- | --- |
| Home | `#/mentor/dashboard` | "Welcome, Renee Alvarez", a rotating tip, new requests / sessions this week / mentees hired, to-dos (48-hour reply target, notes to add) and upcoming sessions with Join buttons |
| Requests | `#/mentor/requests` | Requests from the mentorship form (field, goal, stage, format, availability). **Accept and book** picks a slot from your calendar; **Decline** sends a kind note and passes the request back to matching |
| Mentees | `#/mentor/mentees` | One card per mentee: goals checklist, job-search progress (only if the mentee opts in), private notes, next session, Message, Mark hired |
| Calendar | `#/mentor/calendar` | Weekly availability in Eastern time (open 30-minute slots are generated from it) and upcoming 1:1 and group sessions |
| Group sessions | `#/mentor/sessions` | Publish a session (it appears on job seekers' Group sessions page), see who booked, message attendees, start the video room |
| Connections | `#/mentor/connections` | Every mentee with a **private message line** (no followers or public network). Quick messages for *Running late*, *Need to reschedule*, *Reminder* and *Next step*; **Reschedule** a session in one step (the mentee is messaged automatically and the video room stays the same) or cancel it. Mentees see these in Network → Messages, tagged *Mentor*, and can reply with their own quick messages |
| My mentor profile | `#/mentor/profile` | Fields you mentor in (drives matching), background, bio, live preview |
| Impact | `#/mentor/impact` | Sessions held, rating, mentees hired, average reply time, testimonials |

## Video sessions

Every 1:1 mentorship session and every group session has its own video room (`#/app/room/:id` for job seekers, `#/mentor/room/:id` for mentors).

- **Lobby:** camera preview, mic and camera toggles, clear messages if the browser blocks the camera. The Join button becomes primary 15 minutes before the start; you can open the room early to test it.
- **In the call:** the video runs in an embedded room with screen sharing and chat, plus a side panel with who's in the session and the goal. Mentors get **private notes** they can write during the call. Leaving marks a 1:1 session as held.
- **Who can join:** only the mentor and that mentee (1:1), or the host and people who reserved a seat (group).
- **Provider:** with `DAILY_API_KEY` set in Vercel, `/api/video-room` creates a Daily room that expires after the session. Without it, sessions open in a free **Jitsi Meet** room, so video works with no setup. (The first person in a public Jitsi room may be asked to sign in to start it.)

## Recruiter portal

Built around one promise to job seekers: nobody gets ghosted.

| Page | Route | What it does |
| --- | --- | --- |
| Home | `#/recruiter/dashboard` | "Welcome, Marcus Bell", a rotating tip, three numbers (waiting 10+ days, % updated within 14 days, new this week), a to-do list and who has waited longest |
| Candidate tracker | `#/recruiter/candidates`, `/list` | **Board** (Applied → Screen → Interview → Offer → Closed; drag a card or use its menu) and **Master list** table. Every change updates the candidate's own Job tracker ("Updated by the recruiter") |
| Close the loop | button on Home and the tracker | Pick the candidates you're passing on (10+ day waits pre-selected), edit a respectful message, and decline them all at once. Each gets the message and a Rejected status |
| Job posts | `#/recruiter/jobs` | Post, close and reopen roles; applicant count per post. Open posts appear in job seekers' Open jobs |
| Talent search | `#/recruiter/talent` | Job seekers whose profile says "Open to", by skill, role, location and work type; view profile, message |
| Messages | `#/recruiter/messages` | Slack-style direct messages with candidates. Job seekers see and answer them in Network → Messages |
| Company page | `#/recruiter/company` | LinkedIn-style page: about, how you hire (steps and typical timelines), benefits, open roles and the Responsive Employer badge (80%+ updated within 14 days) |
| Insights | `#/recruiter/insights` | Average days to first response, badge score, pipeline by stage, applicants per open role, offers |

Recruiters see only applications to their own company and only what candidates chose to share; never notes, emails or other applications.

## Job seeker home and menu

The menu on the left, in order: **Home · Job tracker · Mentorship group sessions · Mentorship · Network · Knowledge articles · Blog**, then *Tools* (Inbox, Follow-ups, AI Companion) and *Account* (Settings & Privacy, Log out).

Home greets the user by first and last name ("Welcome, Alex Rivera") with a short encouraging message underneath. The message changes on every login: each account keeps a login count, and `src/lib/encouragement.js` picks the next of 14 messages, so two logins in a row never show the same one.

| Page | Route | What it does |
| --- | --- | --- |
| Mentorship group sessions | `#/app/sessions` | Dated sessions (shown in Eastern time) with host, topic and seats left; filter by Upcoming / Past / My seats, topic and search; reserve, cancel or join the waitlist |
| Mentorship | `#/app/mentors` | Request form: field (12 options), current role, stage, goal, format, frequency, availability and mentor preference; matched mentors update live (or "best match"); My requests shows status; the mentor sees the request in their portal |
| Network | `#/app/network`, `#/app/network/profile` | LinkedIn-style profile with display picture upload (cropped to a 256 px square in the browser), headline, About, experience, education, skills and "Open to". No followers: Slack-style messages instead, with channels, direct messages, unread badges and profiles you can open from any message |
| Knowledge articles | `#/app/learn` | 16 guides listed with the title on the left and read time on the right; filter by topic and read time, sort, search, recommendations |
| Blog | `#/app/blog`, `#/app/blog/new` | Write a post on a job topic (with preview); author name and date shown by each title; estimated read time next to each title; likes, comments, and **Will read** / **Read** lists; filter by topic, search; edit or delete your own posts |

Session seats, messages and profiles are saved per account, like applications. Read times are calculated from each article's word count (`src/lib/readtime.js`, about 175 words a minute), so the label always matches the article.

![Job seeker home](docs/screenshots/home.png)

## Job tracker (job seeker portal)

One page, two views, switched with the tabs at the top (`#/app/tracker` and `#/app/tracker/master`).

- **General:** two lists side by side, each with its total count at the top.
  - **Applied to:** every job you've applied to, newest first, with status, type of work and a follow-up flag.
  - **Open jobs:** listings ranked by **match rate** (0–100%, with the reasons) and a **chance** of hearing back (High / Medium / Low). Tap **I applied** and the job moves to *Applied to*; **Save** keeps it in Open jobs with a Saved tag.
- **Master list:** one numbered table of everything you're tracking: **Job title · Company · Recruiter info · Type of work (Remote / Hybrid / In office) · Status**. Type of work and status are editable in the row; search and filter by status or type.

Match rate is explainable and rule-based (`src/lib/matching.js`, unit-tested): role fit with your target role (up to 60), industry or skills (15), remote or your city (15) and freshness (10). Chance combines match rate with how recently the job was posted, because early applicants are seen first. The old *My Applications* and *Jobs* links now open the matching Job tracker view.

![Job tracker, General view](docs/screenshots/job-tracker.png)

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
| **Knowledge base** | 10 practical articles (follow-ups, applying, interviews, offers, career switching, wellbeing) with search, category filters, recommendations based on your own search, and "Was this helpful?" feedback. |
| **AI Companion** | Chat that uses your own numbers and applications; shows crisis resources when distress appears. |
| **Settings & Privacy** | Consent switches, data export (JSON) and full account deletion. |
| **Mentor portal** | Request inbox with accept (proposed time + note) or decline; editable profile with live preview. |
| **Recruiter portal** | Candidates who applied to the company, status updates visible to the candidate, days-since-update flags, Responsive Employer badge, job posting. |
| **Admin console (staff only)** | Review queue for low-confidence emails, North Star and AI metrics, in-app UX feedback. |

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
src/pages/          one file per screen (mentor/ and recruiter/ portals in subfolders)
src/lib/            state.js (reducer, per-account data), store.jsx (React wrapper), roles.js (guards), auth.js (password hash), business rules, email parser, AI client, router, dates
src/data/           seed JSON: applications, jobs, mentors, candidates, knowledge-base articles (all fictional)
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
