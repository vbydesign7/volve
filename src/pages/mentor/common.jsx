import { useEffect, useMemo } from 'react';
import { useStore, seekerBuckets } from '../../lib/store.jsx';
import { allMentors } from '../../lib/mentors.js';
import { menteesFor, mentorImpact, DEFAULT_AVAILABILITY, allGroupSessions, etInstant } from '../../lib/mentoring.js';
import { conversationsFor } from '../../lib/recruiting.js';
import { summarize } from '../../lib/rules.js';
import seedSessions from '../../data/sessions.json';

const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
/** Next given weekday (0 = Sun) at hh:mm Eastern, at least 1 day ahead. */
function nextDay(dow, hh, mm = 0) {
  const d = new Date(Date.now() + 864e5);
  for (let i = 0; i < 8; i++, d.setDate(d.getDate() + 1)) if (d.getDay() === dow) return etInstant(d.getFullYear(), d.getMonth() + 1, d.getDate(), hh, mm).toISOString();
  return d.toISOString();
}

/** Sample mentees so a fresh browser shows a realistic mentor portal. */
function sampleFor(mentorId) {
  const reqs = [
    { id: `smp-${mentorId}-1`, sample: true, mentorId, state: 'requested', createdAt: ago(5), seekerName: 'Ben Navarro', seekerEmail: 'ben.navarro@example.com',
      details: { field: 'Product management', currentRole: 'Payments Operations Lead', level: 'Actively switching', goal: 'I want to move from payments operations into product operations or an associate PM role, and need help explaining my ops experience in interviews.', format: '1:1 video calls', frequency: 'Every two weeks', availability: 'Weekday evenings ET' } },
    { id: `smp-${mentorId}-2`, sample: true, mentorId, state: 'requested', createdAt: ago(60), seekerName: 'Priya Shah', seekerEmail: 'priya.shah@example.com',
      details: { field: 'Product management', currentRole: 'Customer Support Team Lead', level: 'Exploring the field', goal: 'I am not sure whether product or customer success leadership is the better next step for me. I would love an honest outside view.', format: 'Either', frequency: 'One session', availability: 'Saturday mornings' } },
    { id: `smp-${mentorId}-3`, sample: true, mentorId, state: 'accepted', createdAt: ago(24 * 20), respondedAt: ago(24 * 19), seekerName: 'Jordan Ellis', seekerEmail: 'jordan.ellis@example.com',
      details: { field: 'Product management', currentRole: 'Senior Customer Success Manager', level: 'Actively switching', goal: 'Land an associate PM role focused on onboarding by spring.', format: '1:1 video calls', frequency: 'Every two weeks' } },
    { id: `smp-${mentorId}-4`, sample: true, mentorId, state: 'accepted', createdAt: ago(24 * 70), respondedAt: ago(24 * 69), seekerName: 'Ana Lima', seekerEmail: 'ana.lima@example.com',
      details: { field: 'Product management', currentRole: 'Billing Analyst', level: 'Actively switching', goal: 'Build a product case study from my billing work and get interview-ready.', format: '1:1 video calls', frequency: 'Every two weeks' } },
  ];
  const ms = {
    [`smp-${mentorId}-3`]: { startedAt: ago(24 * 19), hired: false, progress: { applications: 18, interviews: 3, offers: 0 },
      goals: [{ id: 'g1', text: 'Rewrite résumé bullets as product stories', done: true }, { id: 'g2', text: 'Finish the onboarding case study', done: false }, { id: 'g3', text: 'Two mock product-sense interviews', done: false }],
      notes: [{ id: 'n1', text: 'Strong customer stories. Needs to quantify impact; offered to review the case study draft before next session.', at: ago(24 * 6) }],
      sessions: [{ id: 's1', at: ago(24 * 6), minutes: 30, status: 'done' }, { id: 's2', at: nextDay(2, 18, 0), minutes: 30, status: 'scheduled' }] },
    [`smp-${mentorId}-4`]: { startedAt: ago(24 * 69), hired: true, progress: { applications: 26, interviews: 6, offers: 1 },
      goals: [{ id: 'g1', text: 'Case study from billing work', done: true }, { id: 'g2', text: 'Interview prep', done: true }],
      notes: [{ id: 'n1', text: 'Accepted an Associate PM offer at a fintech. Celebrate!', at: ago(24 * 9) }],
      sessions: [{ id: 's1', at: ago(24 * 60), minutes: 30, status: 'done' }, { id: 's2', at: ago(24 * 45), minutes: 30, status: 'done' }, { id: 's3', at: ago(24 * 30), minutes: 45, status: 'done' }] },
  };
  return { requests: reqs, mentorships: ms };
}

/** Shared data for every mentor page. */
export function useMentor() {
  const { state, dispatch } = useStore();
  const mentorId = state.user.mentorId;
  useEffect(() => {
    if (mentorId) dispatch({ type: 'SEED_MENTOR', mentorId, ...sampleFor(mentorId) });
  }, [dispatch, mentorId]);

  const mentors = allMentors(state);
  const me = mentors.find((m) => m.id === mentorId) || { name: state.user.name };
  const availability = state.mentorAvailability[mentorId] || DEFAULT_AVAILABILITY;
  const mentees = useMemo(() => {
    const buckets = seekerBuckets(state);
    return menteesFor(state, mentorId).map((m) => {
      const b = buckets.find((x) => x.email === m.request.seekerEmail);
      // Real job seekers share progress only if they turned it on.
      const progress = b ? (b.account.shareProgress ? (() => { const s = summarize(b.data.applications); return { applications: s.total, interviews: s.interviews, offers: s.offers }; })() : null) : m.progress || null;
      return { ...m, progress, account: b?.account || null };
    });
  }, [state, mentorId]);
  const impact = mentorImpact(state, mentorId, me.rating);
  const groupSessions = allGroupSessions(seedSessions, state.mentorSessions, mentors).filter((s) => s.mentorId === mentorId || s.host?.name === me.name);
  const myEmail = state.user.email.toLowerCase();
  const convs = conversationsFor(state.conversations, myEmail);
  return { state, dispatch, mentorId, me, mentors, availability, mentees, impact, groupSessions, convs, unread: convs.reduce((n, c) => n + c.unread, 0) };
}
