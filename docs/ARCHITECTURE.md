# Architecture notes

## Layers
| Layer | Where | Notes |
| --- | --- | --- |
| UI | `src/pages`, `src/components` | Function components; CSS variables from `src/styles/tokens.css` match the Figma styles |
| Job tracker | `src/pages/JobTracker.jsx`, `src/lib/matching.js` | General (Applied to / Open jobs) and Master list views; match rate, chance and work type are pure, tested functions |
| Video | `src/pages/VideoRoom.jsx`, `api/video-room.js`, `src/lib/mentoring.js` | Lobby + embedded call. `/api/video-room` creates Daily rooms (HMAC-named, expiring) when `DAILY_API_KEY` is set; otherwise the client builds a hashed Jitsi Meet URL. `canJoinRoom()` limits who can enter |
| Roles | `src/lib/roles.js` | Portal per role, `guardRedirect()` used by `App.jsx` (pure, unit-tested) |
| State | `src/lib/state.js`, `src/lib/store.jsx` | Pure reducer in `state.js` (unit-tested); `store.jsx` wraps it in Context and persists to `localStorage` under `volve.v2` |
| Auth (demo) | `src/lib/auth.js` | SHA-256 password hash per account; same error for unknown email and wrong password |
| Rules | `src/lib/rules.js` | Follow-up timing, status lock, matching, summary metrics, North Star (pure, unit-tested) |
| Parsing | `src/lib/parser.js` | Rule-based fallback for email reading; also fills gaps in AI output |
| AI client | `src/lib/ai.js` | Calls `/api/*`, falls back to rules/templates on any failure |
| AI server | `api/*.js` | Key stays server-side; JSON-only prompts; status allow-list; 8,000-char input cap; per-IP rate limit |

## Key rules
- **Follow-up due:** status in Sent, Viewed, Recruiter Screen, Interview Invitation, Interviewing, and 10+ days since the last update or follow-up, unless snoozed or dismissed.
- **Status lock:** a manual change locks the status; AI may then only move it forward (Rejected and Withdrawn always allowed).
- **Confidence threshold:** AI results below 0.8 (or with no company) go to "Needs review".
- **Response rate:** applications past Sent/Viewed/No Response ÷ all applications except Saved.

## Role separation
- Logins: `/login` (choose account type) → `/login/seeker`, `/login/mentor`, `/login/recruiter`; sign-up mirrors this under `/signup/*`; staff use `/admin-login`.
- Per-user data: the signed-in seeker's applications, recruiters, emails, saved jobs and chat sit at the top of the state; on log-out they move to `state.vault[email]` and the next account's own data is loaded. Recruiter and admin actions on a seeker's data go through `ON_BEHALF` so they change only that seeker's records.
- Portals: `/app` job seeker, `/mentor` mentor, `/recruiter` recruiter, `/admin` admin. Public: `/`, `/login`, `/signup`, `/admin-login`.
- Signed-out visitors go to the login page of the portal they asked for; a signed-in user on another role's page goes to their own home.
- In Release 1 accounts live in the browser (`state.accounts`), so guards protect the experience, not data. Phase 2 enforces the same rules on the server with role claims in the session token and per-route authorization, and admin sign-in moves to SSO with two-factor authentication.

## Phase 2 migration (MERN)
1. Add an Express app (or Vercel functions) with MongoDB Atlas; collections follow the ERD: users, applications, statusChanges, inboundEmails, recruiters, followUps, mentorProfiles, sessions.
2. Replace the reducer's persistence with API calls in `store.jsx` (same action names).
3. Add auth (e.g. Auth.js or Clerk) and an inbound-email webhook (e.g. SendGrid/Postmark inbound parse) that calls the same classifier.
