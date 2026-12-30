import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { StatusSelect, StatusBadge, EmptyState, useToast } from '../components/ui.jsx';
import AddApplicationModal from '../components/AddApplicationModal.jsx';
import { useStore, recruiterFor } from '../lib/store.jsx';
import { STATUSES, isFollowUpDue } from '../lib/rules.js';
import { timeAgo, formatShort } from '../lib/dates.js';
import { WORK_TYPES, workTypeOf, splitTracker } from '../lib/matching.js';
import { navigate } from '../lib/router.js';
import jobs from '../data/jobs.json';

const VIEWS = [
  { id: 'general', label: 'General', to: '/app/tracker' },
  { id: 'master', label: 'Master list', to: '/app/tracker/master' },
];

/** Seed listings plus jobs recruiters posted on volve. */
function allJobs(state) {
  return [
    ...state.recruiterJobs.filter((j) => !j.closed).map((j) => ({ ...j, postedHoursAgo: Math.max(0, Math.floor((Date.now() - new Date(j.postedAt)) / 36e5)) })),
    ...jobs,
  ];
}

function postedLabel(h) {
  if (h < 1) return 'Just posted';
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

/** Job tracker for job seekers: "General" (Applied to + Open jobs) and "Master list" (every application in one table). */
export default function JobTracker({ view = 'general' }) {
  const { state } = useStore();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Job tracker</h1>
          <p>{view === 'general' ? 'Jobs you applied to on the left, open jobs ranked by match on the right.' : 'Every application in one list. Change a status any time; your choice wins over AI.'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Add application</button>
      </div>
      <div className="segmented tracker-tabs" role="tablist" aria-label="Job tracker views">
        {VIEWS.map((v) => (
          <button key={v.id} role="tab" aria-selected={view === v.id} aria-pressed={view === v.id} onClick={() => navigate(v.to)}>
            {v.label}
          </button>
        ))}
      </div>
      {view === 'general' ? <General state={state} /> : <MasterList state={state} />}
      {adding && <AddApplicationModal onClose={() => setAdding(false)} />}
    </>
  );
}

function General({ state }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [win, setWin] = useState('0');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [moved, setMoved] = useState(null);

  const { applied, open } = useMemo(() => splitTracker(allJobs(state), state.applications, state.user), [state.applications, state.recruiterJobs, state.user]);
  const shown = open.filter((j) => (win === '0' || j.postedHoursAgo <= Number(win)) && (!remoteOnly || workTypeOf(j) === 'Remote'));

  const apply = (j) => {
    if (j.savedAppId) {
      dispatch({ type: 'SET_STATUS', id: j.savedAppId, status: 'Sent', by: 'user' });
      setMoved(j.savedAppId);
    } else {
      dispatch({ type: 'ADD_APPLICATION', app: { company: j.company, role: j.title, status: 'Sent', source: 'volve. listings', jobUrl: j.url, location: j.location, jobId: j.id, workType: workTypeOf(j) } });
      setMoved(`job:${j.id}`);
    }
    toast(`${j.title} at ${j.company} moved to Applied to`);
  };
  const save = (j) => {
    dispatch({ type: 'ADD_APPLICATION', app: { company: j.company, role: j.title, status: 'Saved', source: 'volve. listings', jobUrl: j.url, location: j.location, jobId: j.id, workType: workTypeOf(j) } });
    toast(`Saved ${j.title}`);
  };

  return (
    <div className="tracker-board">
      <section className="card tracker-col" aria-labelledby="col-applied">
        <div className="tracker-col-head">
          <h2 id="col-applied">Applied to</h2>
          <span className="count-pill" aria-label={`${applied.length} jobs applied to`}>{applied.length}</span>
        </div>
        <p className="small muted">Newest first. Open one to see its history, recruiter and follow-ups.</p>
        {applied.length === 0 ? (
          <EmptyState icon="briefcase" title="Nothing here yet">Tap “I applied” on an open job and it moves here.</EmptyState>
        ) : (
          <ul className="tracker-list">
            {applied.map((a) => {
              const isNew = moved && (moved === a.id || moved === `job:${a.jobId}`);
              const type = workTypeOf(a);
              return (
                <li key={a.id} className={isNew ? 'just-moved' : ''}>
                  <a className="tracker-item" href={`#/app/applications/${a.id}`}>
                    <div className="row-between" style={{ gap: 8, alignItems: 'flex-start' }}>
                      <div style={{ minWidth: 0 }}>
                        <div className="cell-main">{a.role}</div>
                        <div className="cell-sub">{a.company}</div>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                    <div className="row small muted" style={{ gap: 8 }}>
                      {type && <span className="chip chip-outline">{type}</span>}
                      <span>Applied {timeAgo(a.appliedAt || a.createdAt)}</span>
                      {isFollowUpDue(a) && <span className="chip chip-warn">Follow up</span>}
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card tracker-col" aria-labelledby="col-open">
        <div className="tracker-col-head">
          <h2 id="col-open">Open jobs</h2>
          <span className="count-pill" aria-label={`${shown.length} open jobs`}>{shown.length}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <label className="sr-only" htmlFor="open-win">Posted</label>
          <select id="open-win" className="select" style={{ width: 160 }} value={win} onChange={(e) => setWin(e.target.value)}>
            <option value="0">Any time</option>
            <option value="48">Last 48 hours</option>
            <option value="168">Last 7 days</option>
          </select>
          <label className="checkbox small"><input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} /> Remote only</label>
        </div>
        <p className="small muted">Ranked by match rate to your target role ({state.user.targetRole || 'set it in Settings'}). Chance = how likely you are to hear back.</p>
        {shown.length === 0 ? (
          <EmptyState icon="search" title="No open jobs here">Widen the filters, or check back: new postings arrive daily.</EmptyState>
        ) : (
          <ul className="tracker-list">
            {shown.map((j) => (
              <li key={j.id}>
                <article className="tracker-item">
                  <div className="row-between" style={{ gap: 8, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="cell-main">{j.title}</div>
                      <div className="cell-sub">{j.company} · {j.location}{j.salary ? ` · ${j.salary}` : ''}</div>
                    </div>
                    <span className={`chance chance-${j.chance.toLowerCase()}`}>{j.chance} chance</span>
                  </div>
                  <div className="match" title={j.match.reasons.join(' · ') || 'Low overlap with your target role'}>
                    <div className="match-bar" aria-hidden="true"><span style={{ width: `${j.match.score}%` }} /></div>
                    <span className="small"><strong className="num">{j.match.score}%</strong> match</span>
                  </div>
                  {j.match.reasons.length > 0 && <p className="small muted" style={{ margin: 0 }}>{j.match.reasons.slice(0, 2).join(' · ')}</p>}
                  <div className="row small muted" style={{ gap: 8 }}>
                    <span className="chip chip-outline">{workTypeOf(j)}</span>
                    <span><Icon name="clock" size={12} /> {postedLabel(j.postedHoursAgo)}</span>
                    {j.saved && <span className="chip"><Icon name="bookmark" size={12} /> Saved</span>}
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <button className="btn btn-sm btn-primary" onClick={() => apply(j)}><Icon name="check" size={14} /> I applied</button>
                    {!j.saved && <button className="btn btn-sm btn-secondary" onClick={() => save(j)}><Icon name="bookmark" size={14} /> Save</button>}
                    <a className="btn btn-sm btn-ghost" href={j.url} target="_blank" rel="noreferrer">View posting <Icon name="external" size={14} /></a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function RecruiterCell({ state, app }) {
  const r = recruiterFor(state, app);
  if (!r) return <span className="cell-sub">Not added · <a href={`#/app/applications/${app.id}`}>add</a></span>;
  return (
    <div>
      <div className="cell-main" style={{ fontWeight: 500 }}>{r.name}</div>
      <div className="cell-sub">{r.title}</div>
      <div className="row small" style={{ gap: 8 }}>
        {r.email && <a href={`mailto:${r.email}`}>Email</a>}
        {r.linkedin && <a href={r.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
      </div>
    </div>
  );
}

function MasterList({ state }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return [...state.applications]
      .sort((a, b) => new Date(b.appliedAt || b.createdAt) - new Date(a.appliedAt || a.createdAt))
      .filter((a) => status === 'All' || a.status === status)
      .filter((a) => type === 'All' || workTypeOf(a) === type)
      .filter((a) => {
        if (!n) return true;
        const r = recruiterFor(state, a);
        return `${a.role} ${a.company} ${a.location} ${r?.name || ''}`.toLowerCase().includes(n);
      });
  }, [state.applications, state.recruiters, q, status, type]);

  const setRowStatus = (a, s) => {
    dispatch({ type: 'SET_STATUS', id: a.id, status: s, by: 'user' });
    toast(`${a.company}: status set to ${s}`);
  };
  const setRowType = (a, t) => {
    dispatch({ type: 'UPDATE_APPLICATION', id: a.id, fields: { workType: t } });
    toast(`${a.company}: type of work set to ${t}`);
  };

  return (
    <>
      <div className="card card-tight toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="ml-q">Search the master list</label>
          <input id="ml-q" className="input" placeholder="Job title, company or recruiter" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="ml-status">Filter by status</label>
        <select id="ml-status" className="select" style={{ width: 190 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="sr-only" htmlFor="ml-type">Filter by type of work</label>
        <select id="ml-type" className="select" style={{ width: 170 }} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="All">All work types</option>
          {WORK_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <span className="small muted" style={{ marginLeft: 'auto' }}><strong className="num">{rows.length}</strong> of {state.applications.length} jobs</span>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {rows.length === 0 ? (
          <EmptyState icon="search" title={state.applications.length ? 'No jobs match' : 'Your master list is empty'}>
            {state.applications.length ? 'Try another status, type of work or search.' : 'Add an application, or tap “I applied” on an open job in General.'}
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap responsive">
              <table className="table master-table">
                <caption className="sr-only">Master list of your job applications</caption>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: 40 }}>#</th>
                    <th scope="col">Job title</th>
                    <th scope="col">Company</th>
                    <th scope="col">Recruiter info</th>
                    <th scope="col">Type of work</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a, i) => (
                    <tr key={a.id}>
                      <td className="num muted">{i + 1}</td>
                      <td>
                        <a className="row-link" href={`#/app/applications/${a.id}`}>
                          <div className="cell-main">{a.role}</div>
                          <div className="cell-sub">{a.appliedAt ? `Applied ${formatShort(a.appliedAt)}` : 'Not applied yet'}</div>
                        </a>
                      </td>
                      <td>
                        <div className="cell-main" style={{ fontWeight: 500 }}>{a.company}</div>
                        {a.location && <div className="cell-sub">{a.location}</div>}
                      </td>
                      <td><RecruiterCell state={state} app={a} /></td>
                      <td>
                        <label className="sr-only" htmlFor={`wt-${a.id}`}>Type of work for {a.company}</label>
                        <select id={`wt-${a.id}`} className="select select-sm" value={workTypeOf(a) || ''} onChange={(e) => setRowType(a, e.target.value)}>
                          {!workTypeOf(a) && <option value="">Not set</option>}
                          {WORK_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </td>
                      <td><StatusSelect id={`ms-${a.id}`} label={`Status for ${a.company}`} value={a.status} onChange={(s) => setRowStatus(a, s)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="app-cards" style={{ padding: 12 }}>
              {rows.map((a, i) => {
                const r = recruiterFor(state, a);
                return (
                  <a key={a.id} className="app-card" href={`#/app/applications/${a.id}`}>
                    <div className="row-between">
                      <strong style={{ color: 'var(--forest)' }}>{i + 1}. {a.role}</strong>
                      <StatusBadge status={a.status} />
                    </div>
                    <span className="small">{a.company}{workTypeOf(a) ? ` · ${workTypeOf(a)}` : ''}</span>
                    <span className="small muted">Recruiter: {r ? `${r.name}, ${r.title}` : 'not added'}</span>
                  </a>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}
