// App state and reducer (pure JS, unit-tested). store.jsx wraps it in React Context + localStorage.
// All reads and writes go through here, so Phase 2 can swap localStorage for a REST API (Express + MongoDB)
// without touching the screens. See Technical Design → ADR-002.
import { canAIChangeStatus, CONFIDENCE_THRESHOLD, findMatchingApplication } from './rules.js';

export const STORAGE_KEY = 'volve.v2';

// Sample data comes from seed.js (JSON files); store.jsx plugs it in so this file stays runnable in Node tests.
let buildSampleData = () => ({ applications: [], recruiters: [], emails: [], feedback: [] });
export function setSampleBuilder(fn) {
  buildSampleData = fn;
}

export function uid(prefix = 'id') {
  const rand = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export function makeForwardingAddress(name = 'you') {
  const first = (name.trim().split(/\s+/)[0] || 'you').toLowerCase().replace(/[^a-z0-9]/g, '') || 'you';
  const code = Math.random().toString(36).slice(2, 6);
  return `${first}.${code}@in.volve.app`;
}

export const EMPTY = {
  user: null, // the signed-in account: role is 'seeker' | 'mentor' | 'recruiter' | 'admin'
  accounts: {}, // accounts in this browser, keyed by lower-case email (password stored only as a hash)
  vault: {}, // each job seeker's own data while they are signed out, keyed by lower-case email
  // The signed-in job seeker's own data (empty for every other role):
  applications: [],
  recruiters: [],
  emails: [],
  savedJobs: [],
  mentorRequests: [],
  feedback: [],
  chat: [],
  sessions: [], // ids of mentorship group sessions this seeker reserved
  messages: {}, // network: messages this seeker sent, by channel id ('general', 'dm:n1', …)
  readAt: {}, // network: when each conversation was last opened
  dms: [], // network: people this seeker opened a direct message with
  readingList: {}, // blog: post slug → 'will' (will read) | 'read'
  // Shared across accounts:
  candidates: [], // recruiter portal: other (fictional) applicants
  recruiterJobs: [], // jobs posted by recruiters; shown in the job seeker's Job tracker (Open jobs)
  mentorProfiles: {}, // mentor edits to their public profile, keyed by mentor id
  mentorships: {}, // per accepted mentor request: goals, private notes, sessions, hired
  mentorAvailability: {}, // mentor id → weekly slots [{ day, start, end }] in Eastern time
  mentorSessions: [], // group sessions proposed by mentors (shown to job seekers)
  conversations: {}, // direct messages between accounts (e.g. recruiter ↔ job seeker), by conversation key
  companies: {}, // company page edits by recruiters, keyed by company name
  blogPosts: [], // blog posts written by job seekers (everyone can read them)
  blogComments: {}, // comments by post slug
  blogLikes: {}, // post slug → emails of people who liked it
};

export { ROLE_HOME } from './roles.js';

const DEMO_ACCOUNTS = {
  seeker: {
    name: 'Alex Rivera', email: 'alex@example.com', targetRole: 'Associate Product Manager', industry: 'SaaS', location: 'Orlando, FL', switchingCareers: true, onboarded: true,
    headline: 'Billing operations analyst moving into product management',
    about: 'Five years fixing quote-to-cash and billing processes. I like finding the root cause of messy problems and working with engineers to fix them for good. Now moving into product, with a focus on fintech and SaaS.',
    experience: [
      { title: 'Senior Billing Operations Analyst', company: 'Atlas Retail Group', years: '2022–2026' },
      { title: 'Billing Analyst', company: 'Harbor Utilities', years: '2020–2022' },
    ],
    education: [{ school: 'University of Central Florida', credential: 'BS, Finance', year: '2019' }],
    skills: ['Quote-to-cash', 'Salesforce CPQ', 'SQL', 'Process design', 'User interviews'],
    openTo: ['Associate Product Manager', 'Product Operations', 'Remote or Orlando'],
  },
  mentor: { name: 'Renee Alvarez', email: 'renee@mentors.example', mentorId: 'm1', onboarded: true },
  recruiter: { name: 'Marcus Bell', email: 'marcus.bell@cedarfinancial.example', company: 'Cedar Financial', recruiterId: 'r3', title: 'Recruiter, Technology', onboarded: true },
  admin: { name: 'Super admin', email: 'admin@volve.app', onboarded: true },
};
// SHA-256 of "volve:<email>:volvedemo" (see lib/auth.js), so the demo accounts can also log in by hand.
const DEMO_HASH = {
  seeker: '81ada1e105fe94b59d087d8372da0965fbb487f42d1a501456965ebd4128c109',
  mentor: '2beb3186a03ef5896621c4bff61e8537ea8f726ce2c359aaabcf221e6aa17645',
  recruiter: 'd48ddf0556d1ca6968382b6e33cec9fd3bb54dccb3b40b24302c5fe4ed2a51a1',
  admin: 'ba23b3080a29c7830df56615e62973a7eda928da1f42f258dd86d4a9e97f2032',
};
export const DEMO_EMAILS = Object.fromEntries(Object.entries(DEMO_ACCOUNTS).map(([k, v]) => [k, v.email]));

/** Data that belongs to one job seeker. Everything else in the store is shared. */
export const PERSONAL = ['applications', 'recruiters', 'emails', 'savedJobs', 'chat', 'sessions', 'messages', 'readAt', 'dms', 'readingList'];
const key = (u) => u.email.toLowerCase();
const emptyPersonal = () => ({ applications: [], recruiters: [], emails: [], savedJobs: [], chat: [], sessions: [], messages: {}, readAt: {}, dms: [], readingList: {} });
const pickPersonal = (s) => Object.fromEntries(PERSONAL.map((k) => [k, s[k]]));

function samplePersonal(state) {
  const { feedback, ...rest } = buildSampleData();
  return { personal: { ...emptyPersonal(), ...rest }, feedback: state.feedback.length ? state.feedback : feedback };
}

/** Put the signed-in seeker's data away, then load the next account's own data (or nothing). */
function switchTo(state, user, { stash = true } = {}) {
  let s = state;
  if (stash && s.user?.role === 'seeker') s = { ...s, vault: { ...s.vault, [key(s.user)]: pickPersonal(s) } };
  const personal = user?.role === 'seeker' ? { ...emptyPersonal(), ...(s.vault[key(user)] || {}) } : emptyPersonal();
  // Count logins so the home page can show a different encouraging message each time.
  if (user) user = { ...user, loginCount: (user.loginCount || 0) + 1 };
  s = { ...s, ...personal, user: user || null };
  if (user) s.accounts = { ...s.accounts, [key(user)]: user };
  return s;
}

/** Every job seeker's data with their account, for the recruiter and admin views. */
export function seekerBuckets(state) {
  const list = Object.entries(state.vault)
    .filter(([email]) => !(state.user?.role === 'seeker' && email === key(state.user)))
    .map(([email, data]) => ({ email, account: state.accounts[email], data }));
  if (state.user?.role === 'seeker') list.unshift({ email: key(state.user), account: state.user, data: pickPersonal(state) });
  return list.filter((b) => b.account);
}

/** Make sure recruiters and admins have someone to look at in a fresh browser. */
function ensureDemoSeeker(state) {
  if (Object.keys(state.vault).length || state.user?.role === 'seeker') return state;
  const email = DEMO_ACCOUNTS.seeker.email;
  const { personal, feedback } = samplePersonal(state);
  const acct = state.accounts[email] || { ...makeUser('seeker', DEMO_ACCOUNTS.seeker), pwHash: DEMO_HASH.seeker };
  return { ...state, feedback, vault: { ...state.vault, [email]: personal }, accounts: { ...state.accounts, [email]: acct } };
}

function makeUser(role, fields) {
  const base = { id: uid('u'), role, createdAt: now(), onboarded: role !== 'seeker', ...fields };
  if (role === 'seeker') {
    return {
      targetRole: '', industry: '', location: '', switchingCareers: false,
      forwardingAddress: makeForwardingAddress(fields.name),
      consents: { mentorShare: false, recruiterLookup: true, directory: false },
      ...base,
    };
  }
  if (role === 'mentor' && !base.mentorId) base.mentorId = uid('m');
  return base;
}

function withAccount(state, user) {
  return { ...state, user, accounts: { ...state.accounts, [user.email.toLowerCase()]: user } };
}

/** A fresh browser starts with the four demo accounts (password "volvedemo") and the demo seeker's sample data. */
export function seedDemo(state = EMPTY) {
  const accounts = { ...state.accounts };
  for (const role of Object.keys(DEMO_ACCOUNTS)) {
    const email = DEMO_ACCOUNTS[role].email;
    if (!accounts[email]) accounts[email] = { ...makeUser(role, DEMO_ACCOUNTS[role]), pwHash: DEMO_HASH[role] };
  }
  return ensureDemoSeeker({ ...state, accounts });
}

export function load() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : seedDemo(EMPTY);
  } catch {
    return seedDemo(EMPTY);
  }
}

function now() {
  return new Date().toISOString();
}

function withStatus(app, status, by) {
  if (app.status === status) return app;
  const at = now();
  return {
    ...app,
    status,
    lastUpdateAt: at,
    appliedAt: app.appliedAt || (status !== 'Saved' ? at : null),
    statusLocked: by === 'user' ? true : app.statusLocked,
    snoozedUntil: null,
    followUpDismissed: false,
    history: [...(app.history || []), { from: app.status, to: status, by, at }],
  };
}

export function reducer(state, action) {
  switch (action.type) {
    case 'SIGN_UP': {
      const { name, email, withSample, role = 'seeker', fields = {}, pwHash } = action;
      const user = { ...makeUser(role, { name, email, ...fields }), pwHash };
      let next = switchTo(state, user);
      if (role === 'seeker' && withSample) {
        const { personal, feedback } = samplePersonal(next);
        next = { ...next, ...personal, feedback };
      }
      return role === 'seeker' ? next : ensureDemoSeeker(next);
    }
    case 'LOG_IN': {
      // The login page has already checked the password hash and the account type.
      const acct = state.accounts[action.email.toLowerCase()];
      return acct ? switchTo(state, acct) : state;
    }
    case 'DEMO_LOGIN': {
      const email = DEMO_ACCOUNTS[action.role].email;
      const user = state.accounts[email] || { ...makeUser(action.role, DEMO_ACCOUNTS[action.role]), pwHash: DEMO_HASH[action.role] };
      let next = switchTo(state, user);
      if (action.role === 'seeker' && !next.applications.length && !next.vault[email]) {
        const { personal, feedback } = samplePersonal(next);
        next = { ...next, ...personal, feedback };
      }
      return action.role === 'seeker' ? next : ensureDemoSeeker(next);
    }
    case 'LOG_OUT':
      return switchTo(state, null);
    case 'ON_BEHALF': {
      // A recruiter or admin acts on one job seeker's data (e.g. a status update or a review-queue fix).
      const bucket = state.vault[action.email];
      if (!bucket) return state;
      const after = reducer({ ...state, ...bucket, user: state.accounts[action.email] }, action.action);
      return { ...state, feedback: after.feedback, vault: { ...state.vault, [action.email]: pickPersonal(after) } };
    }
    case 'UPDATE_USER': {
      const user = { ...state.user, ...action.fields };
      return withAccount(state, user);
    }
    case 'MENTOR_RESPOND': {
      // Accept (with a booked slot) or decline. A decline goes back to matching so the job seeker isn't left hanging.
      const at = now();
      const next = { ...state, mentorRequests: state.mentorRequests.map((r) => (r.id === action.id ? { ...r, state: action.state, reply: action.reply || '', proposedTime: action.proposedTime || '', sessionAt: action.sessionAt || null, respondedAt: at } : r)) };
      if (action.state === 'declined' && action.rematch) {
        // Pass the request back to matching so the job seeker gets another mentor instead of a dead end.
        const r0 = state.mentorRequests.find((x) => x.id === action.id);
        if (r0) next.mentorRequests = [...next.mentorRequests, { ...r0, id: uid('mr'), mentorId: null, state: 'matching', reply: '', respondedAt: null, createdAt: at, declinedBy: [...(r0.declinedBy || []), r0.mentorId] }];
      }
      if (action.state !== 'accepted') return next;
      const r = state.mentorRequests.find((x) => x.id === action.id);
      const goal = r?.details?.goal ? [{ id: uid('g'), text: r.details.goal, done: false }] : [];
      const sessions = action.sessionAt ? [{ id: uid('s'), at: action.sessionAt, minutes: action.minutes || 30, status: 'scheduled' }] : [];
      return { ...next, mentorships: { ...state.mentorships, [action.id]: { goals: goal, notes: [], sessions, hired: false, startedAt: at } } };
    }
    case 'MENTORSHIP_UPDATE':
      return { ...state, mentorships: { ...state.mentorships, [action.id]: { ...(state.mentorships[action.id] || { goals: [], notes: [], sessions: [] }), ...action.fields } } };
    case 'ADD_MENTOR_NOTE': {
      const m = state.mentorships[action.id] || { goals: [], notes: [], sessions: [] };
      return { ...state, mentorships: { ...state.mentorships, [action.id]: { ...m, notes: [{ id: uid('n'), text: action.text.trim(), at: now() }, ...m.notes] } } };
    }
    case 'SCHEDULE_SESSION': {
      const m = state.mentorships[action.id] || { goals: [], notes: [], sessions: [] };
      return { ...state, mentorships: { ...state.mentorships, [action.id]: { ...m, sessions: [...m.sessions, { id: uid('s'), at: action.at, minutes: action.minutes || 30, status: 'scheduled' }] } } };
    }
    case 'SESSION_STATUS': {
      const m = state.mentorships[action.id];
      if (!m) return state;
      return { ...state, mentorships: { ...state.mentorships, [action.id]: { ...m, sessions: m.sessions.map((x) => (x.id === action.sessionId ? { ...x, status: action.status } : x)) } } };
    }
    case 'RESCHEDULE_SESSION': {
      const m = state.mentorships[action.id];
      if (!m) return state;
      return { ...state, mentorships: { ...state.mentorships, [action.id]: { ...m, sessions: m.sessions.map((x) => (x.id === action.sessionId ? { ...x, at: action.at, rescheduledFrom: x.rescheduledFrom || x.at, status: 'scheduled' } : x)) } } };
    }
    case 'SET_AVAILABILITY':
      return { ...state, mentorAvailability: { ...state.mentorAvailability, [action.mentorId]: action.slots } };
    case 'PROPOSE_GROUP_SESSION':
      return { ...state, mentorSessions: [...state.mentorSessions, { id: uid('gs'), createdAt: now(), status: 'published', taken: 0, ...action.session }] };
    case 'CANCEL_GROUP_SESSION':
      return { ...state, mentorSessions: state.mentorSessions.filter((x) => x.id !== action.id) };
    case 'SEED_MENTOR': {
      // Sample mentees so a mentor's portal isn't empty in a fresh browser. Runs once per mentor.
      if (state.mentorRequests.some((r) => r.mentorId === action.mentorId && r.sample)) return state;
      return { ...state, mentorRequests: [...state.mentorRequests, ...action.requests], mentorships: { ...state.mentorships, ...action.mentorships } };
    }
    case 'UPDATE_MENTOR_PROFILE':
      return { ...state, mentorProfiles: { ...state.mentorProfiles, [action.mentorId]: { ...(state.mentorProfiles[action.mentorId] || {}), ...action.fields } } };
    case 'SEED_CANDIDATES':
      return state.candidates.length ? state : { ...state, candidates: action.candidates };
    case 'CANDIDATE_STATUS':
      return { ...state, candidates: state.candidates.map((c) => (c.id === action.id ? { ...c, status: action.status, updatedAt: now() } : c)) };
    case 'POST_JOB':
      return { ...state, recruiterJobs: [{ id: uid('job'), postedAt: now(), ...action.job }, ...state.recruiterJobs] };
    case 'CLOSE_JOB':
      return { ...state, recruiterJobs: state.recruiterJobs.map((j) => (j.id === action.id ? { ...j, closed: true } : j)) };
    case 'REOPEN_JOB':
      return { ...state, recruiterJobs: state.recruiterJobs.map((j) => (j.id === action.id ? { ...j, closed: false, postedAt: now() } : j)) };
    case 'SEED_COMPANY_JOBS':
      return state.recruiterJobs.some((j) => j.company === action.company) ? state : { ...state, recruiterJobs: [...state.recruiterJobs, ...action.jobs] };
    case 'UPDATE_COMPANY':
      return { ...state, companies: { ...state.companies, [action.company]: { ...(state.companies[action.company] || {}), ...action.fields } } };
    case 'MARK_CONV_READ': {
      const c = state.conversations[action.key];
      if (!c || !state.user) return state;
      return { ...state, conversations: { ...state.conversations, [action.key]: { ...c, readBy: { ...(c.readBy || {}), [state.user.email.toLowerCase()]: c.messages.length } } } };
    }
    case 'SEND_DIRECT': {
      // Direct message from the signed-in account to another party ({ key, name, role }).
      const text = action.text.trim();
      if (!text || !state.user) return state;
      const meKey = state.user.email.toLowerCase();
      const k = [meKey, action.to.key].sort().join('|');
      const prev = state.conversations[k] || { parties: [{ key: meKey, name: state.user.name, role: state.user.role === 'recruiter' ? `Recruiter, ${state.user.company}` : state.user.role === 'mentor' ? 'Mentor' : state.user.headline || 'Job seeker' }, action.to], messages: [] };
      const msg = { id: uid('dm'), from: meKey, text, at: now() };
      return { ...state, conversations: { ...state.conversations, [k]: { ...prev, messages: [...prev.messages, msg], readBy: { ...(prev.readBy || {}), [meKey]: prev.messages.length + 1 } } } };
    }
    case 'LOAD_SAMPLE': {
      const { personal, feedback } = samplePersonal(state);
      return { ...state, ...personal, feedback };
    }
    case 'ADD_APPLICATION': {
      const at = now();
      const status = action.app.status || 'Sent';
      const app = {
        id: uid('a'),
        location: '',
        source: 'Other',
        jobUrl: '',
        recruiterId: null,
        notes: '',
        nextStep: '',
        snoozedUntil: null,
        lastFollowUpAt: null,
        followUpDismissed: false,
        statusLocked: false,
        ...action.app,
        status,
        createdAt: at,
        appliedAt: status === 'Saved' ? null : at,
        lastUpdateAt: at,
        history: [{ from: null, to: status, by: action.by || 'user', at }],
      };
      return { ...state, applications: [app, ...state.applications] };
    }
    case 'SET_STATUS':
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.id ? withStatus(a, action.status, action.by || 'user') : a)),
      };
    case 'UPDATE_APPLICATION':
      return {
        ...state,
        applications: state.applications.map((a) => (a.id === action.id ? { ...a, ...action.fields } : a)),
      };
    case 'DELETE_APPLICATION':
      return { ...state, applications: state.applications.filter((a) => a.id !== action.id) };
    case 'SNOOZE':
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id ? { ...a, snoozedUntil: new Date(Date.now() + action.days * 864e5).toISOString() } : a,
        ),
      };
    case 'DISMISS_FOLLOW_UP':
      return { ...state, applications: state.applications.map((a) => (a.id === action.id ? { ...a, followUpDismissed: true } : a)) };
    case 'MARK_FOLLOWED_UP': {
      const at = now();
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id
            ? { ...a, lastFollowUpAt: at, snoozedUntil: null, history: [...a.history, { from: a.status, to: a.status, by: 'user', at, note: 'Followed up with recruiter' }] }
            : a,
        ),
      };
    }
    case 'UPSERT_RECRUITER': {
      const exists = state.recruiters.find((r) => r.id === action.recruiter.id);
      return {
        ...state,
        recruiters: exists
          ? state.recruiters.map((r) => (r.id === action.recruiter.id ? action.recruiter : r))
          : [...state.recruiters, action.recruiter],
      };
    }
    case 'INGEST_EMAIL':
      return ingestEmail(state, action);
    case 'RESOLVE_EMAIL': {
      // Admin or user picks the status for a queued email.
      const email = state.emails.find((e) => e.id === action.id);
      if (!email) return state;
      const fixed = { ...email.parsed, ...action.fields, confidence: 1, source: action.by || 'admin' };
      const base = { ...state, emails: state.emails.filter((e) => e.id !== action.id) };
      return ingestEmail(base, { email: { ...email, parsed: fixed }, by: action.by || 'admin', force: true });
    }
    case 'DISCARD_EMAIL':
      return { ...state, emails: state.emails.map((e) => (e.id === action.id ? { ...e, state: 'discarded' } : e)) };
    case 'RSVP_SESSION':
      return state.sessions.includes(action.id) ? state : { ...state, sessions: [...state.sessions, action.id] };
    case 'CANCEL_SESSION':
      return { ...state, sessions: state.sessions.filter((id) => id !== action.id) };
    case 'SEND_MESSAGE': {
      const text = action.text.trim();
      if (!text) return state;
      const msg = { id: uid('msg'), from: 'me', text, at: now() };
      return { ...state, messages: { ...state.messages, [action.channel]: [...(state.messages[action.channel] || []), msg] }, readAt: { ...state.readAt, [action.channel]: msg.at } };
    }
    case 'MARK_READ':
      return { ...state, readAt: { ...state.readAt, [action.channel]: now() } };
    case 'OPEN_DM':
      return state.dms.includes(action.personId) ? state : { ...state, dms: [...state.dms, action.personId] };
    case 'SAVE_POST': {
      // Create or update a blog post written by the signed-in user.
      const at = now();
      const existing = state.blogPosts.find((p) => p.slug === action.post.slug);
      if (existing) {
        if (existing.authorEmail !== state.user.email.toLowerCase()) return state;
        return { ...state, blogPosts: state.blogPosts.map((p) => (p.slug === existing.slug ? { ...p, ...action.post, updatedAt: at } : p)) };
      }
      const post = { ...action.post, author: state.user.name, authorEmail: state.user.email.toLowerCase(), authorRole: state.user.headline || 'volve. member', createdAt: at };
      return { ...state, blogPosts: [post, ...state.blogPosts] };
    }
    case 'DELETE_POST': {
      const own = state.blogPosts.some((p) => p.slug === action.slug && p.authorEmail === state.user.email.toLowerCase());
      if (!own) return state;
      const { [action.slug]: _c, ...blogComments } = state.blogComments;
      const { [action.slug]: _l, ...blogLikes } = state.blogLikes;
      return { ...state, blogPosts: state.blogPosts.filter((p) => p.slug !== action.slug), blogComments, blogLikes };
    }
    case 'ADD_COMMENT': {
      const text = action.text.trim();
      if (!text) return state;
      const c = { id: uid('c'), author: state.user.name, authorEmail: state.user.email.toLowerCase(), text, at: now() };
      return { ...state, blogComments: { ...state.blogComments, [action.slug]: [...(state.blogComments[action.slug] || []), c] } };
    }
    case 'DELETE_COMMENT':
      return { ...state, blogComments: { ...state.blogComments, [action.slug]: (state.blogComments[action.slug] || []).filter((c) => !(c.id === action.id && c.authorEmail === state.user.email.toLowerCase())) } };
    case 'TOGGLE_LIKE': {
      const me = state.user.email.toLowerCase();
      const list = state.blogLikes[action.slug] || [];
      return { ...state, blogLikes: { ...state.blogLikes, [action.slug]: list.includes(me) ? list.filter((e) => e !== me) : [...list, me] } };
    }
    case 'SET_READING': {
      // list: 'will' | 'read' | null (remove)
      const { [action.slug]: _old, ...rest } = state.readingList;
      return { ...state, readingList: action.list ? { ...rest, [action.slug]: action.list } : rest };
    }
    case 'SAVE_JOB':
      return { ...state, savedJobs: state.savedJobs.includes(action.id) ? state.savedJobs : [...state.savedJobs, action.id] };
    case 'REQUEST_MENTOR':
      return {
        ...state,
        mentorRequests: [...state.mentorRequests, { id: uid('mr'), mentorId: action.mentorId || null, message: action.message, details: action.details || null, createdAt: now(), state: action.mentorId ? 'requested' : 'matching', seekerEmail: state.user?.email?.toLowerCase(), seekerName: state.user?.name || 'Job seeker', seekerTarget: state.user?.targetRole || '' }],
      };
    case 'ADD_FEEDBACK':
      return { ...state, feedback: [{ id: uid('f'), createdAt: now(), ...action.feedback }, ...state.feedback] };
    case 'CHAT_ADD':
      return { ...state, chat: [...state.chat, ...action.messages].slice(-60) };
    case 'CHAT_CLEAR':
      return { ...state, chat: [] };
    case 'DELETE_ACCOUNT': {
      // Removes this account and everything that belongs only to it.
      if (!state.user) return state;
      const k = key(state.user);
      const { [k]: _gone, ...accounts } = state.accounts;
      const { [k]: _data, ...vault } = state.vault;
      const mentorRequests = state.mentorRequests.filter((r) => r.seekerEmail !== k);
      return switchTo({ ...state, accounts, vault, mentorRequests }, null, { stash: false });
    }
    default:
      return state;
  }
}

/**
 * Adds an email and applies it to an application:
 * - below the confidence threshold (and not forced) → "needs_review", no status change
 * - match found → status updated if the status-lock rule allows it
 * - no match → new application created
 */
function ingestEmail(state, { email, by = 'ai', force = false }) {
  const p = email.parsed || {};
  const id = email.id || uid('e');
  const confident = force || (p.status && p.confidence >= CONFIDENCE_THRESHOLD && p.company);
  if (!confident) {
    return { ...state, emails: [{ ...email, id, state: 'needs_review', applicationId: null }, ...state.emails] };
  }
  let applications = state.applications;
  let recruiters = state.recruiters;
  let match = findMatchingApplication(applications, { company: p.company, role: p.role });
  let note = '';

  // Save the sender as the recruiter contact when it's a person (not a no-reply address).
  let recruiterId = match?.recruiterId || null;
  if (p.senderEmail && !/no-?reply|donotreply|notifications?@/i.test(p.senderEmail) && !recruiterId) {
    const existing = recruiters.find((r) => r.email.toLowerCase() === p.senderEmail.toLowerCase());
    if (existing) recruiterId = existing.id;
    else {
      recruiterId = uid('r');
      recruiters = [
        ...recruiters,
        { id: recruiterId, name: p.senderName || p.senderEmail, email: p.senderEmail, linkedin: '', company: p.company, title: '', source: 'email', optedOut: false },
      ];
    }
  }

  if (match) {
    if (canAIChangeStatus(match, p.status) || force) {
      applications = applications.map((a) =>
        a.id === match.id ? { ...withStatus(a, p.status, by), recruiterId: a.recruiterId || recruiterId } : a,
      );
      note = a11yNote(match.status, p.status);
    } else {
      note = `Kept your status "${match.status}" (AI suggested "${p.status}").`;
      applications = applications.map((a) =>
        a.id === match.id
          ? { ...a, recruiterId: a.recruiterId || recruiterId, history: [...a.history, { from: a.status, to: a.status, by, at: now(), note }] }
          : a,
      );
    }
  } else {
    const at = now();
    const created = {
      id: uid('a'),
      company: p.company,
      role: p.role || 'Role not stated',
      location: '',
      source: 'Email',
      jobUrl: '',
      recruiterId,
      notes: '',
      nextStep: '',
      status: p.status,
      appliedAt: at,
      createdAt: at,
      lastUpdateAt: at,
      statusLocked: false,
      snoozedUntil: null,
      lastFollowUpAt: null,
      followUpDismissed: false,
      history: [{ from: null, to: p.status, by, at }],
    };
    applications = [created, ...applications];
    match = created;
    note = 'Created a new application.';
  }
  return {
    ...state,
    applications,
    recruiters,
    emails: [{ ...email, id, state: 'processed', applicationId: match.id, note }, ...state.emails.filter((e) => e.id !== id)],
  };
}

function a11yNote(from, to) {
  return from === to ? `Status stays ${to}.` : `Status changed from ${from} to ${to}.`;
}


export function recruiterFor(state, app) {
  if (!app?.recruiterId) return null;
  const r = state.recruiters.find((x) => x.id === app.recruiterId);
  return r && !r.optedOut ? r : null;
}

export function exportData(state) {
  // Exports only the signed-in account's own data, never other accounts or password hashes.
  const { pwHash, ...user } = state.user || {};
  const mine = state.user?.role === 'seeker' ? pickPersonal(state) : {};
  const mentorRequests = state.mentorRequests.filter((r) => r.seekerEmail === key(state.user) || r.mentorId === state.user?.mentorId);
  return JSON.stringify({ exportedAt: now(), app: 'volve.', version: 2, user, ...mine, mentorRequests }, null, 2);
}
