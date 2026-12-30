// Mentor portal logic: availability → bookable slots (Eastern time), mentees, impact and video-room access.
// Pure and unit-tested; no React, no JSON imports.
export const TZ = 'America/New_York';
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DEFAULT_AVAILABILITY = [
  { day: 2, start: '18:00', end: '20:00' },
  { day: 4, start: '18:00', end: '20:00' },
  { day: 6, start: '10:00', end: '12:00' },
];

/** Minutes between a UTC instant and the same wall-clock time in Eastern (handles daylight saving). */
function etOffsetMinutes(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(date).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((asUtc - date.getTime()) / 60000);
}
/** The UTC instant for a wall-clock time in Eastern. */
export function etInstant(y, m, d, hh, mm) {
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  return new Date(guess.getTime() - etOffsetMinutes(guess) * 60000);
}
export function etLabel(iso, opts = {}) {
  const d = new Date(iso);
  const day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: TZ });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  return opts.timeOnly ? `${time} ET` : `${day} · ${time} ET`;
}

/** Open slots in the next `days` days from weekly availability, skipping times already booked. */
export function upcomingSlots(availability = [], { from = new Date(), days = 14, minutes = 30, booked = [] } = {}) {
  const taken = new Set(booked.map((b) => new Date(b).getTime()));
  const out = [];
  for (let i = 0; i <= days; i++) {
    const probe = new Date(from.getTime() + i * 864e5);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(probe).map((x) => [x.type, x.value]));
    const dow = DAYS.indexOf(p.weekday);
    for (const a of availability.filter((s) => s.day === dow)) {
      const [sh, sm] = a.start.split(':').map(Number);
      const [eh, em] = a.end.split(':').map(Number);
      for (let t = sh * 60 + sm; t + minutes <= eh * 60 + em; t += minutes) {
        const at = etInstant(+p.year, +p.month, +p.day, Math.floor(t / 60), t % 60);
        if (at.getTime() > from.getTime() + 2 * 36e5 && !taken.has(at.getTime())) out.push(at.toISOString());
      }
    }
  }
  return [...new Set(out)].sort();
}

/** Accepted requests for this mentor, each joined with its mentorship record (goals, notes, sessions, hired). */
export function menteesFor(state, mentorId) {
  return state.mentorRequests
    .filter((r) => r.mentorId === mentorId && r.state === 'accepted')
    .map((r) => ({ request: r, ...(state.mentorships[r.id] || { goals: [], notes: [], sessions: [], hired: false }) }));
}

/** Numbers for the mentor's Home and Impact pages. */
export function mentorImpact(state, mentorId, baseRating = null, now = new Date()) {
  const mine = state.mentorRequests.filter((r) => r.mentorId === mentorId);
  const mentees = menteesFor(state, mentorId);
  const sessions = mentees.flatMap((m) => m.sessions.map((s) => ({ ...s, mentee: m.request.seekerName, requestId: m.request.id })));
  const replies = mine.filter((r) => r.respondedAt).map((r) => (new Date(r.respondedAt) - new Date(r.createdAt)) / 36e5);
  const weekAhead = now.getTime() + 7 * 864e5;
  return {
    pending: mine.filter((r) => r.state === 'requested').length,
    overdue: mine.filter((r) => r.state === 'requested' && now - new Date(r.createdAt) > 48 * 36e5).length,
    mentees: mentees.length,
    hired: mentees.filter((m) => m.hired).length,
    held: sessions.filter((s) => s.status === 'done').length,
    upcoming: sessions.filter((s) => s.status === 'scheduled' && new Date(s.at) >= new Date(now.getTime() - 60 * 60000)).sort((a, b) => new Date(a.at) - new Date(b.at)),
    thisWeek: sessions.filter((s) => s.status === 'scheduled' && new Date(s.at) >= now && new Date(s.at) <= weekAhead).length,
    avgReplyHours: replies.length ? Math.round((replies.reduce((a, b) => a + b, 0) / replies.length) * 10) / 10 : null,
    rating: baseRating,
  };
}

/**
 * Video rooms. 1:1 rooms are "mr-<requestId>-<sessionId>", group rooms "gs-<sessionId>".
 * Only the mentor and that mentee (1:1) or the host and people with a seat (group) may join.
 */
export function canJoinRoom(roomId, { user, state, groupSessions = [] }) {
  if (!user) return false;
  const email = user.email.toLowerCase();
  if (roomId.startsWith('mr-')) {
    const reqId = roomId.slice(3).split('~')[0];
    const r = state.mentorRequests.find((x) => x.id === reqId && x.state === 'accepted');
    if (!r) return false;
    return (user.role === 'mentor' && user.mentorId === r.mentorId) || (user.role === 'seeker' && r.seekerEmail === email);
  }
  if (roomId.startsWith('gs-')) {
    const s = groupSessions.find((x) => x.id === roomId.slice(3));
    if (!s) return false;
    return (user.role === 'mentor' && (s.mentorId === user.mentorId || s.host?.name === user.name)) || (user.role === 'seeker' && (state.sessions || []).includes(s.id));
  }
  return false;
}
export const oneToOneRoom = (requestId, sessionId) => `mr-${requestId}~${sessionId}`;
export const groupRoom = (sessionId) => `gs-${sessionId}`;

/** When the Join button turns on: 15 minutes before the start until the end. */
export function joinWindow(startIso, minutes = 60, now = new Date()) {
  const start = new Date(startIso).getTime();
  const t = now.getTime();
  if (t < start - 15 * 60000) return 'early';
  if (t > start + minutes * 60000) return 'ended';
  return 'open';
}

/** Public Jitsi Meet room: works with no account; the name is long and hashed so it isn't easy to guess. */
export function jitsiUrl(roomId, displayName = '') {
  let h = 2166136261;
  for (const ch of `volve:${roomId}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const name = `volve-${roomId.replace(/[^a-z0-9]/gi, '')}-${h.toString(36)}`;
  const cfg = ['config.prejoinPageEnabled=false', 'config.disableDeepLinking=true', `userInfo.displayName=${encodeURIComponent(JSON.stringify(displayName))}`];
  return `https://meet.jit.si/${name}#${cfg.join('&')}`;
}

/** Group sessions shown to everyone: the published list plus sessions mentors proposed. */
export function allGroupSessions(seed = [], proposed = [], mentors = []) {
  const fromMentors = proposed.map((s) => {
    const m = mentors.find((x) => x.id === s.mentorId);
    return { ...s, host: { name: m?.name || 'volve. mentor', role: m?.currentRole || 'Mentor' }, proposed: true };
  });
  return [...seed, ...fromMentors].sort((a, b) => new Date(a.start) - new Date(b.start));
}
