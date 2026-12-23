import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { normalizeCompany } from '../lib/rules.js';
import jobs from '../data/jobs.json';

const WINDOWS = { 24: 'Last 24 hours', 48: 'Last 48 hours', 168: 'Last 7 days', 0: 'Any time' };

/** Simple keyword fit between the job and the user's target role (a light, explainable "AI match"). */
function fit(job, user) {
  const want = `${user.targetRole} ${user.industry}`.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  const have = `${job.title} ${job.tags.join(' ')}`.toLowerCase();
  if (!want.length) return null;
  const hits = want.filter((w) => have.includes(w)).length;
  return Math.round((hits / want.length) * 100);
}

function postedLabel(h) {
  if (h < 1) return 'Just posted';
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

export default function Jobs() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [win, setWin] = useState('48');
  const [remote, setRemote] = useState(false);

  const applied = new Set(state.applications.map((a) => `${normalizeCompany(a.company)}|${a.role.toLowerCase()}`));
  const rows = useMemo(
    () =>
      jobs
        .filter((j) => win === '0' || j.postedHoursAgo <= Number(win))
        .filter((j) => !remote || j.remote)
        .filter((j) => !q.trim() || `${j.title} ${j.company} ${j.tags.join(' ')} ${j.location}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => a.postedHoursAgo - b.postedHoursAgo),
    [q, win, remote],
  );

  const add = (j, status) => {
    dispatch({ type: 'ADD_APPLICATION', app: { company: j.company, role: j.title, status, source: 'volve. listings', jobUrl: j.url, location: j.location } });
    if (status === 'Saved') dispatch({ type: 'SAVE_JOB', id: j.id });
    toast(status === 'Saved' ? `Saved ${j.title}` : `Added ${j.title} at ${j.company} as Sent`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Jobs</h1>
          <p>Fresh postings first. Applying in the first 48 hours gives you the best chance to be seen.</p>
        </div>
      </div>
      <div className="banner neutral">
        <span className="banner-icon">
          <Icon name="sparkle" size={16} />
        </span>
        <div className="small">
          <strong>Coming in Phase 2:</strong> an AI agent that applies to matching jobs for Members, within your rules and a daily cap, with your approval first. Listings here are sample data.
        </div>
      </div>
      <div className="card card-tight toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="job-q">Search jobs</label>
          <input id="job-q" className="input" placeholder="Title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="job-win">Posted</label>
        <select id="job-win" className="select" style={{ width: 180 }} value={win} onChange={(e) => setWin(e.target.value)}>
          {Object.entries(WINDOWS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="checkbox small">
          <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} /> Remote only
        </label>
      </div>
      {rows.length === 0 ? (
        <div className="card"><EmptyState icon="briefcase" title="No jobs in this window">Widen the "Posted" filter to see more.</EmptyState></div>
      ) : (
        <div className="grid grid-2">
          {rows.map((j) => {
            const score = fit(j, state.user);
            const done = applied.has(`${normalizeCompany(j.company)}|${j.title.toLowerCase()}`);
            return (
              <article key={j.id} className="card stack-sm">
                <div className="row-between">
                  <span className={`chip${j.postedHoursAgo <= 48 ? '' : ' chip-outline'}`}>
                    <Icon name="clock" size={12} /> {postedLabel(j.postedHoursAgo)}
                  </span>
                  {score !== null && <span className="small muted">Match to your target: <strong className="num">{score}%</strong></span>}
                </div>
                <h3>{j.title}</h3>
                <p className="small muted">
                  {j.company} · {j.location} · {j.salary}
                </p>
                <div className="row" style={{ gap: 6 }}>
                  {j.tags.map((t) => <span key={t} className="chip chip-outline">{t}</span>)}
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  {done ? (
                    <span className="chip"><Icon name="check" size={12} /> In My Applications</span>
                  ) : (
                    <>
                      <button className="btn btn-sm btn-primary" onClick={() => add(j, 'Sent')}>I applied</button>
                      <button className="btn btn-sm btn-secondary" onClick={() => add(j, 'Saved')}><Icon name="bookmark" size={14} /> Save</button>
                    </>
                  )}
                  <a className="btn btn-sm btn-ghost" href={j.url} target="_blank" rel="noreferrer">View posting <Icon name="external" size={14} /></a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
