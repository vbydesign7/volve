import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Stat, StatusBadge, EmptyState, useToast } from '../components/ui.jsx';
import { useStore, seekerBuckets } from '../lib/store.jsx';

/** All job seekers' data, merged for the staff view. Each email keeps a pointer to its owner. */
function allData(state) {
  const b = seekerBuckets(state);
  return {
    seekers: b.length,
    applications: b.flatMap((x) => x.data.applications),
    emails: b.flatMap((x) => x.data.emails.map((e) => ({ ...e, owner: x.email, ownerName: x.account.name }))),
  };
}
import { STATUSES, northStar, summarize } from '../lib/rules.js';
import { timeAgo } from '../lib/dates.js';

export default function Admin() {
  const { state } = useStore();
  const [tab, setTab] = useState('queue');
  const data = allData(state);
  const queue = data.emails.filter((e) => e.state === 'needs_review');
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Admin console</h1>
          <p>Support and product view across all {data.seekers} job-seeker account{data.seekers === 1 ? '' : 's'} in this browser.</p>
        </div>
      </div>
      <div className="tabs" role="tablist" aria-label="Admin sections">
        {[['queue', `Review queue (${queue.length})`], ['metrics', 'Metrics'], ['feedback', `UX feedback (${state.feedback.length})`]].map(([k, l]) => (
          <button key={k} role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`} className="tab" onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="stack">
        {tab === 'queue' && <Queue queue={queue} />}
        {tab === 'metrics' && <Metrics data={data} />}
        {tab === 'feedback' && <Feedback />}
      </div>
    </>
  );
}

function Queue({ queue }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [picks, setPicks] = useState({});
  if (!queue.length) return <div className="card"><EmptyState icon="check" title="Queue is clear">Emails the AI labels with less than 80% confidence appear here.</EmptyState></div>;
  return queue.map((e) => {
    const p = picks[e.id] || { status: e.parsed?.status || 'Sent', company: e.parsed?.company || '' };
    const set = (k, v) => setPicks({ ...picks, [e.id]: { ...p, [k]: v } });
    return (
      <div key={e.id} className="card stack-sm">
        <div className="row-between">
          <strong>{e.subject}</strong>
          <span className="small muted">{timeAgo(e.receivedAt)} · AI confidence {Math.round((e.parsed?.confidence || 0) * 100)}%{e.parsed?.status ? ` · guessed ${e.parsed.status}` : ''}</span>
        </div>
        <span className="small muted">{e.from} · forwarded by {e.ownerName}</span>
        <p className="small" style={{ whiteSpace: 'pre-wrap', background: 'var(--cloud)', padding: 12, borderRadius: 8 }}>{e.body}</p>
        <div className="row">
          <label className="sr-only" htmlFor={`aq-c-${e.id}`}>Company</label>
          <input id={`aq-c-${e.id}`} className="input" style={{ maxWidth: 240 }} placeholder="Company" value={p.company} onChange={(ev) => set('company', ev.target.value)} />
          <label className="sr-only" htmlFor={`aq-s-${e.id}`}>Correct status</label>
          <select id={`aq-s-${e.id}`} className="select" style={{ maxWidth: 220 }} value={p.status} onChange={(ev) => set('status', ev.target.value)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary btn-sm" disabled={!p.company.trim()} onClick={() => { dispatch({ type: 'ON_BEHALF', email: e.owner, action: { type: 'RESOLVE_EMAIL', id: e.id, fields: { status: p.status, company: p.company.trim() }, by: 'admin' } }); toast('Relabeled and applied'); }}>
            <Icon name="check" size={14} /> Relabel and apply
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => { dispatch({ type: 'ON_BEHALF', email: e.owner, action: { type: 'DISCARD_EMAIL', id: e.id } }); toast('Discarded'); }}>Not job-related</button>
        </div>
      </div>
    );
  });
}

function Metrics({ data: state }) {
  const s = summarize(state.applications);
  const ns = northStar(state.applications);
  const processed = state.emails.filter((e) => e.state === 'processed');
  const review = state.emails.filter((e) => e.state === 'needs_review');
  const all = processed.length + review.length;
  const autoRate = all ? Math.round((processed.length / all) * 100) : 0;
  const corrections = state.applications.flatMap((a) => a.history).filter((h) => h.by === 'admin').length;
  const aiChanges = state.applications.flatMap((a) => a.history).filter((h) => h.by === 'ai').length;
  return (
    <>
      <div className="grid grid-4">
        <Stat label="North Star" value={`${ns}%`} foot="Known status within 14 days (target 70%)" />
        <Stat label="Auto-labeled emails" value={`${autoRate}%`} foot={`${processed.length} applied, ${review.length} in review`} />
        <Stat label="AI status changes" value={aiChanges} foot={`${corrections} corrected by support`} />
        <Stat label="Response rate" value={`${s.responseRate}%`} foot={`${s.total} tracked applications`} />
      </div>
      <div className="card">
        <div className="card-header"><h2>Applications by status</h2></div>
        <div className="row" style={{ gap: 8 }}>
          {STATUSES.filter((st) => s.byStatus[st]).map((st) => (
            <span key={st} className="row" style={{ gap: 6 }}><StatusBadge status={st} /><strong className="num">{s.byStatus[st]}</strong></span>
          ))}
        </div>
      </div>
      <div className="card small muted">
        Phase 1 back end adds cross-user metrics, accuracy against the 50-email test set and queue alerts (PRD F18).
      </div>
    </>
  );
}

function Feedback() {
  const { state } = useStore();
  const fb = state.feedback;
  if (!fb.length) return <div className="card"><EmptyState icon="message" title="No feedback yet">The Feedback button in the top bar collects ratings per screen.</EmptyState></div>;
  const avg = (fb.reduce((n, f) => n + (f.rating || 0), 0) / fb.length).toFixed(1);
  const byScreen = fb.reduce((m, f) => ({ ...m, [f.screen]: [...(m[f.screen] || []), f.rating] }), {});
  return (
    <>
      <div className="grid grid-3">
        <Stat label="Average rating" value={`${avg} / 5`} foot={`${fb.length} responses`} />
        {Object.entries(byScreen).slice(0, 2).map(([screen, rs]) => (
          <Stat key={screen} label={screen} value={`${(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1)} / 5`} foot={`${rs.length} response${rs.length > 1 ? 's' : ''}`} />
        ))}
      </div>
      <div className="card">
        <div className="list">
          {fb.map((f) => (
            <div key={f.id} className="list-item" style={{ alignItems: 'flex-start' }}>
              <span className="chip">{f.rating}/5</span>
              <div className="grow">
                <strong>{f.screen}</strong>
                <p className="small">{f.comment || <span className="muted">No comment</span>}</p>
              </div>
              <span className="small muted">{timeAgo(f.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
