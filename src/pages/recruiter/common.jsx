import { useEffect, useMemo } from 'react';
import { useStore } from '../../lib/store.jsx';
import { daysAgoIso } from '../../lib/dates.js';
import { companyCandidates, recruiterMetrics, conversationsFor } from '../../lib/recruiting.js';
import candidates from '../../data/candidates.json';
import companies from '../../data/companies.json';

/** Everything the recruiter pages share: seeds sample data once, then returns candidates, jobs, company page and metrics. */
export function useRecruiter() {
  const { state, dispatch } = useStore();
  const company = state.user.company;
  const seed = companies[company] || null;

  useEffect(() => {
    dispatch({ type: 'SEED_CANDIDATES', candidates: candidates.map(({ appliedDaysAgo, ...c }) => ({ ...c, appliedAt: daysAgoIso(appliedDaysAgo), updatedAt: daysAgoIso(Math.max(0, appliedDaysAgo - 2)) })) });
    if (seed) dispatch({ type: 'SEED_COMPANY_JOBS', company, jobs: seed.jobs.map(({ postedDaysAgo, ...j }, i) => ({ ...j, id: `seed-${i}`, company, url: 'https://example.com/jobs', postedAt: daysAgoIso(postedDaysAgo) })) });
  }, [dispatch, company, seed]);

  const cands = useMemo(() => companyCandidates(state, company), [state.vault, state.applications, state.candidates, company]);
  const jobs = state.recruiterJobs.filter((j) => j.company === company);
  const profile = { name: company, ...(seed || { about: '', benefits: [], process: [] }), ...(state.companies[company] || {}) };
  const metrics = useMemo(() => recruiterMetrics(cands, jobs.filter((j) => !j.closed)), [cands, jobs]);
  const me = state.user.email.toLowerCase();
  const convs = conversationsFor(state.conversations, me);
  return { state, dispatch, company, cands, jobs, profile, metrics, me, convs, unread: convs.reduce((n, c) => n + c.unread, 0) };
}
