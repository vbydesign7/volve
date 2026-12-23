// Single app store: React Context + useReducer, saved to localStorage.
// All reads and writes go through here, so Phase 2 can swap localStorage for a REST API (Express + MongoDB)
// without touching the screens. See Technical Design → ADR-002.
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { buildSampleData } from './seed.js';
import { canAIChangeStatus, CONFIDENCE_THRESHOLD, findMatchingApplication } from './rules.js';

const STORAGE_KEY = 'volve.v1';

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

const EMPTY = {
  user: null,
  viewAs: 'seeker', // 'seeker' | 'admin' (demo role switch)
  applications: [],
  recruiters: [],
  emails: [],
  savedJobs: [],
  mentorRequests: [],
  feedback: [],
  chat: [],
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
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

function reducer(state, action) {
  switch (action.type) {
    case 'SIGN_UP': {
      const { name, email, withSample } = action;
      const sample = withSample ? buildSampleData() : { applications: [], recruiters: [], emails: [], feedback: [] };
      return {
        ...EMPTY,
        ...sample,
        user: {
          id: uid('u'),
          name,
          email,
          targetRole: '',
          industry: '',
          location: '',
          switchingCareers: false,
          forwardingAddress: makeForwardingAddress(name),
          consents: { mentorShare: false, recruiterLookup: true, directory: false },
          onboarded: false,
          createdAt: now(),
        },
      };
    }
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.fields } };
    case 'SET_VIEW_AS':
      return { ...state, viewAs: action.viewAs };
    case 'LOAD_SAMPLE': {
      const sample = buildSampleData();
      return { ...state, ...sample, feedback: [...state.feedback, ...sample.feedback] };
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
    case 'SAVE_JOB':
      return { ...state, savedJobs: state.savedJobs.includes(action.id) ? state.savedJobs : [...state.savedJobs, action.id] };
    case 'REQUEST_MENTOR':
      return {
        ...state,
        mentorRequests: [...state.mentorRequests, { id: uid('mr'), mentorId: action.mentorId, message: action.message, createdAt: now(), state: 'requested' }],
      };
    case 'ADD_FEEDBACK':
      return { ...state, feedback: [{ id: uid('f'), createdAt: now(), ...action.feedback }, ...state.feedback] };
    case 'CHAT_ADD':
      return { ...state, chat: [...state.chat, ...action.messages].slice(-60) };
    case 'CHAT_CLEAR':
      return { ...state, chat: [] };
    case 'DELETE_ACCOUNT':
      return EMPTY;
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

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      if (state.user) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage full or blocked: the app keeps working in memory */
    }
  }, [state]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function recruiterFor(state, app) {
  if (!app?.recruiterId) return null;
  const r = state.recruiters.find((x) => x.id === app.recruiterId);
  return r && !r.optedOut ? r : null;
}

export function exportData(state) {
  const { chat, ...rest } = state;
  return JSON.stringify({ exportedAt: now(), app: 'volve.', version: 1, ...rest, chat }, null, 2);
}
