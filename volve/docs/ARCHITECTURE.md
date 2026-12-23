# Architecture notes

## Layers
| Layer | Where | Notes |
| --- | --- | --- |
| UI | `src/pages`, `src/components` | Function components; CSS variables from `src/styles/tokens.css` match the Figma styles |
| State | `src/lib/store.jsx` | Context + reducer; persisted to `localStorage` under `volve.v1` |
| Rules | `src/lib/rules.js` | Follow-up timing, status lock, matching, summary metrics, North Star (pure, unit-tested) |
| Parsing | `src/lib/parser.js` | Rule-based fallback for email reading; also fills gaps in AI output |
| AI client | `src/lib/ai.js` | Calls `/api/*`, falls back to rules/templates on any failure |
| AI server | `api/*.js` | Key stays server-side; JSON-only prompts; status allow-list; 8,000-char input cap; per-IP rate limit |

## Key rules
- **Follow-up due:** status in Sent, Viewed, Recruiter Screen, Interview Invitation, Interviewing, and 10+ days since the last update or follow-up, unless snoozed or dismissed.
- **Status lock:** a manual change locks the status; AI may then only move it forward (Rejected and Withdrawn always allowed).
- **Confidence threshold:** AI results below 0.8 (or with no company) go to "Needs review".
- **Response rate:** applications past Sent/Viewed/No Response ÷ all applications except Saved.

## Phase 2 migration (MERN)
1. Add an Express app (or Vercel functions) with MongoDB Atlas; collections follow the ERD: users, applications, statusChanges, inboundEmails, recruiters, followUps, mentorProfiles, sessions.
2. Replace the reducer's persistence with API calls in `store.jsx` (same action names).
3. Add auth (e.g. Auth.js or Clerk) and an inbound-email webhook (e.g. SendGrid/Postmark inbound parse) that calls the same classifier.
