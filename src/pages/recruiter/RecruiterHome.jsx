import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Stat, Avatar } from '../../components/ui.jsx';
import { isWaiting, BADGE_THRESHOLD } from '../../lib/recruiting.js';
import { encouragementFor, RECRUITER_ENCOURAGEMENTS } from '../../lib/encouragement.js';
import { useRecruiter } from './common.jsx';
import { CloseLoopModal, CandidateModal, DaysChip } from './shared.jsx';

/** Recruiter home: welcome, the three numbers that matter, and a short to-do list. */
export default function RecruiterHome() {
  const { state, company, cands, jobs, metrics, unread } = useRecruiter();
  const [closing, setClosing] = useState(false);
  const [viewing, setViewing] = useState(null);
  const waiting = cands.filter((c) => isWaiting(c));
  const fresh = cands.filter((c) => c.status === 'Sent');
  const byRole = waiting.reduce((m, c) => ({ ...m, [c.role]: (m[c.role] || 0) + 1 }), {});
  const quiet = metrics.perJob.filter((j) => j.applicants === 0);

  const todos = [
    ...Object.entries(byRole).map(([role, n]) => ({ icon: 'clock', text: `${n} candidate${n === 1 ? '' : 's'} for ${role} ${n === 1 ? "hasn't" : "haven't"} heard back in 10+ days`, href: '#/recruiter/candidates/list', cta: 'Update' })),
    fresh.length && { icon: 'inbox', text: `${fresh.length} new application${fresh.length === 1 ? '' : 's'} to review`, href: '#/recruiter/candidates', cta: 'Review' },
    unread && { icon: 'message', text: `${unread} unread message${unread === 1 ? '' : 's'} from candidates`, href: '#/recruiter/messages', cta: 'Open' },
    ...quiet.map((j) => ({ icon: 'briefcase', text: `${j.title} has no applicants yet. Try Talent search.`, href: '#/recruiter/talent', cta: 'Search' })),
  ].filter(Boolean);

  return (
    <>
      <div className="page-head welcome">
        <div>
          <h1>Welcome, {state.user.name}</h1>
          <p className="encourage"><Icon name="sparkle" size={14} /> {encouragementFor(state.user.loginCount, RECRUITER_ENCOURAGEMENTS)}</p>
          <p className="small muted" style={{ margin: 0 }}>{state.user.title ? `${state.user.title} · ` : ''}{company} · {jobs.filter((j) => !j.closed).length} open roles</p>
        </div>
        <button className="btn btn-primary" onClick={() => setClosing(true)} disabled={!metrics.open}><Icon name="check" size={16} /> Close the loop</button>
      </div>

      <div className="grid grid-3">
        <Stat label="Waiting 10+ days for an update" value={metrics.waiting} foot={metrics.waiting ? 'Send them a quick update' : 'Nobody is waiting. Nice work.'} />
        <Stat label="Updated within 14 days" value={`${metrics.responsiveRate}%`} foot={metrics.responsiveRate >= BADGE_THRESHOLD ? 'Responsive Employer badge earned' : `Badge at ${BADGE_THRESHOLD}%`} />
        <Stat label="New applicants this week" value={metrics.newThisWeek} foot={`${metrics.open} open candidates in total`} />
      </div>

      <div className="grid grid-main">
        <div className="card stack-sm">
          <h2>To do</h2>
          {todos.length === 0 ? <p className="muted">You're all caught up.</p> : (
            <ul className="todo-list">
              {todos.map((t, i) => (
                <li key={i}><span className="profile-list-icon"><Icon name={t.icon} size={16} /></span><span className="grow">{t.text}</span><a className="btn btn-sm btn-secondary" href={t.href}>{t.cta}</a></li>
              ))}
            </ul>
          )}
        </div>
        <div className="card stack-sm">
          <h2>Waiting longest</h2>
          {waiting.length === 0 ? <p className="small muted">No one has waited 10+ days.</p> : waiting.slice(0, 5).map((c) => (
            <button key={c.id} className="link-btn row" style={{ gap: 10, flexWrap: 'nowrap', textAlign: 'left' }} onClick={() => setViewing(c)}>
              <Avatar name={c.name} src={c.photo} size={32} />
              <span className="grow"><strong>{c.name}</strong><span className="small muted" style={{ display: 'block' }}>{c.role}</span></span>
              <DaysChip c={c} />
            </button>
          ))}
        </div>
      </div>
      {closing && <CloseLoopModal cands={cands} company={company} onClose={() => setClosing(false)} />}
      {viewing && <CandidateModal c={cands.find((x) => x.id === viewing.id) || viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
