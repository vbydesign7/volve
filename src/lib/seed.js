// Turns the JSON seed files (which use relative "daysAgo" values) into dated records,
// so the demo always looks current no matter when it is opened.
import applications from '../data/applications.json';
import recruiters from '../data/recruiters.json';
import emails from '../data/emails.json';
import feedback from '../data/feedback.json';
import { daysAgoIso } from './dates.js';

export function buildSampleData(now = new Date()) {
  const apps = applications.map((a) => {
    let prev = null;
    const history = a.history.map((h) => {
      const entry = { from: prev, to: h.to, by: h.by || 'user', at: daysAgoIso(h.daysAgo, now) };
      prev = h.to;
      return entry;
    });
    const last = history[history.length - 1];
    const first = history[0];
    return {
      id: a.id,
      company: a.company,
      role: a.role,
      location: a.location,
      source: a.source,
      jobUrl: a.jobUrl,
      recruiterId: a.recruiterId,
      notes: a.notes,
      nextStep: a.nextStep,
      status: last.to,
      appliedAt: first.to === 'Saved' ? null : first.at,
      createdAt: first.at,
      lastUpdateAt: last.at,
      statusLocked: Boolean(a.statusLocked),
      snoozedUntil: null,
      lastFollowUpAt: null,
      followUpDismissed: false,
      history,
    };
  });
  return {
    applications: apps,
    recruiters: recruiters.map((r) => ({ ...r })),
    emails: emails.map(({ daysAgo, ...e }) => ({ ...e, receivedAt: daysAgoIso(daysAgo, now) })),
    feedback: feedback.map(({ daysAgo, ...f }) => ({ ...f, createdAt: daysAgoIso(daysAgo, now) })),
  };
}
