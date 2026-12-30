# Changelog

## 1.9.1 — 2026-12-30
- **Connections** replaces Messages in the mentor portal: a private line with each mentee, quick messages for schedule changes (running late, need to reschedule, reminder, next step), one-step **Reschedule** that moves the session and tells the mentee, and cancel.
- Job seekers see mentor messages in Network → Messages with a *Mentor* tag and a "private conversation" notice, can start the conversation from **Message Renee** on their Mentorship page, and have quick replies (running late, need to reschedule, thank you). Rescheduled times update on their Mentorship page automatically.

## 1.9.0 — 2026-12-30
- **Mentor portal rebuilt:** Home, Requests (accept by booking a slot from your availability, or decline and pass back to matching), Mentees (goals, opt-in progress, private notes, mark hired), Calendar (weekly availability in Eastern time and upcoming sessions), Group sessions (publish, attendees, message attendees), Messages, profile with mentoring fields, and Impact.
- **Video sessions** for 1:1 mentorship and group sessions: lobby with camera and mic check, embedded call with screen share, side panel with private notes for mentors, access limited to the people in the session. Uses Daily when `DAILY_API_KEY` is set (new `/api/video-room`), otherwise free Jitsi Meet rooms.
- Job seekers: Join buttons on Mentorship requests and reserved Group sessions; mentor-published sessions appear in Group sessions; option to share job-search progress with mentors.
- Tests for time zones, slots, join windows, room access, booking, declining and group sessions (60 passing).

## 1.8.0 — 2026-12-30
- **Recruiter portal rebuilt:** Home (welcome, three key numbers, to-do list, longest waits), Candidate tracker with **Board** (drag and drop between Applied, Screen, Interview, Offer, Closed) and **Master list**, **Close the loop** (decline several candidates at once with a respectful, editable message), Job posts (close and reopen, applicant counts), Talent search, Messages, Company page and Insights.
- **Messages between accounts:** recruiters message candidates; job seekers see and reply in Network → Messages, with unread badges on both sides.
- Cedar Financial sample data: company page, three open roles and ten sample applicants.
- Closed job posts no longer appear in job seekers' Open jobs.
- New `src/lib/recruiting.js` with tests for stages, metrics, close the loop and two-way messages (51 passing).

## 1.7.0 — 2026-12-29
- **Blog:**
  - Write a post on a job topic (career switch, job search, interviews, résumés & applications, networking, career growth, workplace), with Write/Preview, simple formatting and a live word count and read time.
  - Every post shows the author's name and the date it was created next to the title, and an estimated read time.
  - Like posts, comment on them (delete your own comments), and save them to **Will read** or **Read**.
  - Tabs: All posts, Will read, Read, My posts; filter by topic and search.
  - Authors can edit or delete their own posts. Posts, comments and likes are visible to everyone; reading lists are personal.
- Tests for writing, likes, comments, reading lists and author-only editing (47 passing).

## 1.6.0 — 2026-12-29
- **Network** is now two views:
  - **My profile:** LinkedIn-style, with display picture upload, headline, location, About, experience, education, skills and "Open to". Fully editable.
  - **Messages:** Slack-style channels (#general, #job-leads, #product-management, #career-switchers, #interview-prep) and direct messages, with unread badges, grouped messages, Enter to send, and profiles that open from any name or avatar. No follower or following lists.
- **Mentorship** is now a request form: choose the field (12 options), your stage, goal, format, frequency, availability and mentor preference. Matching mentors appear as you fill it in; send to the best match or pick one. Requests show their status, and mentors see the field and goal in their portal.
- Mentors have fields of expertise; new `src/lib/mentorship.js` and `src/lib/messages.js` with tests (43 passing).

## 1.5.0 — 2026-12-29
- **Knowledge articles** redesigned as a list: title on the left, read time on the right. Filters for topic and read time (quick, 5–15 min, 15+ min), sort, search and "Clear filters".
- Six new articles: How to break into Product Management (20 min), How to leverage AI (10 min), How to break into Software Engineering, How to get that promotion, How to network without the awkwardness, How to explain a layoff in interviews. The earlier ten stay.
- Read times are now calculated from word count rather than typed in.
- **Mentorship group sessions** now use real dates and times (Eastern), with "How to network" by Faisal Khan on Dec 31 at 8:00 PM ET, "How to get that promotion" and "How to break into Software Engineering", plus six more. Filters: Upcoming / Past / My seats, topic and search.
- "Put it into practice" on each article links to the matching page (sessions, mentors, network, AI companion, Job tracker).

## 1.4.0 — 2026-12-29
- **New job seeker menu:** Home, Job tracker, Mentorship group sessions, Mentorship, Network, Knowledge articles, Blog; Inbox, Follow-ups and AI Companion move under *Tools*.
- **Home welcome:** "Welcome, First Last" with an encouraging message that changes on every login (login count kept per account).
- **New pages:** Mentorship group sessions (reserve/cancel seats, waitlist), Network (connect with peers, recruiters, hiring managers), Blog (featured post, community stories, product updates).
- Renamed: Mentors → Mentorship, Knowledge base → Knowledge articles, Dashboard → Home.
- Tests for the rotating message and per-account seats and connections (38 passing).

## 1.3.0 — 2026-12-29
- **Job tracker** in the job seeker portal with two views:
  - **General:** *Applied to* and *Open jobs* side by side, each with a total count; open jobs show match rate and chance of hearing back; "I applied" moves a job to *Applied to*.
  - **Master list:** numbered table with job title, company, recruiter info, type of work and status (type and status editable inline), plus search and filters.
- Job tracker replaces the separate *My Applications* and *Jobs* pages in the menu; old links redirect to the matching view.
- Applications now store `jobId` and `workType` (derived from the location when not set).
- New `src/lib/matching.js` with tests (36 tests passing).

## 1.2.0 — 2026-12-27
- **Separate login for each account type:** `/login` asks "Are you a job seeker, mentor or recruiter?" and links to `/login/seeker`, `/login/mentor` and `/login/recruiter` (each with its own sign-up). Admins keep their own `/admin-login`.
- **Separate login for each user:** passwords are checked against a SHA-256 hash; each job seeker's applications, emails, saved jobs and chats are stored per account and swapped in only for that account. Data export includes only your own data; deleting an account removes its login and data.
- Recruiters and admins see job seekers across accounts (status only for recruiters); their updates go to the right person's data.
- Signed-out visitors are sent to the login page of the portal they tried to open. Log out from onboarding.
- Store logic moved to `src/lib/state.js` with tests for account isolation (31 tests passing).

## 1.1.0 — 2026-12-23
- **Role separation:** separate job seeker, mentor, recruiter and admin portals with route guards (`src/lib/roles.js`). The "View as" switch was removed; job seekers have no admin tools and admins have no job-seeker tools.
- **Login:** bold "Are you a job seeker, mentor or recruiter?" role picker, role-specific sign-up fields, a demo button per role, and a small "Admin access" link (bottom right) to a staff-only login.
- **Knowledge base** for job seekers: 10 articles, search, category filters, personalised recommendations, article feedback.
- **Mentor portal:** accept/decline requests with a proposed time and note; editable public profile.
- **Recruiter portal:** candidate statuses visible to candidates, Responsive Employer badge, job posting (shown first on the seeker Jobs page).
- Log out from the sidebar and Settings; Settings is role-aware.
- Tests: role-guard and article checks (25 passing).

## 1.0.0 — 2026-12-21
- Release 1: sign-up and onboarding, forwarding address, Inbox with AI email reading, My Applications with status history,
  follow-up reminders, recruiter contact, AI follow-up drafts, job listings (fresh first), mentors, AI companion,
  settings and privacy (export, delete, consents), admin console (review queue, metrics, UX feedback).
- Claude integration through Vercel serverless functions, with rule-based fallbacks when no API key is set.
- Unit tests for business rules, the email parser and the API functions; GitHub Actions CI.
