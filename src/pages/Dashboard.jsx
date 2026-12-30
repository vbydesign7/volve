import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Stat, StatusBadge, EmptyState } from '../components/ui.jsx';
import AddApplicationModal from '../components/AddApplicationModal.jsx';
import { useStore } from '../lib/store.jsx';
import { summarize, isFollowUpDue, daysSinceActivity, nextBestAction, STATUSES, STATUS_GROUP } from '../lib/rules.js';
import { timeAgo } from '../lib/dates.js';
import { encouragementFor } from '../lib/encouragement.js';

/** Home page greeting: full name, plus an encouraging line that changes on every login. */
function Welcome({ user, children }) {
  return (
    <div className="page-head welcome">
      <div>
        <h1>Welcome, {user.name}</h1>
        <p className="encourage"><Icon name="sparkle" size={14} /> {encouragementFor(user.loginCount)}</p>
        <p className="small muted" style={{ margin: 0 }}>
          {user.targetRole ? `Searching for ${user.targetRole} roles` : 'Your search at a glance'}
          {user.location ? ` · ${user.location}` : ''}
        </p>
      </div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { state, dispatch } = useStore();
  const [adding, setAdding] = useState(false);
  const apps = state.applications;
  const s = summarize(apps);
  const due = apps.filter((a) => isFollowUpDue(a)).sort((a, b) => daysSinceActivity(b) - daysSinceActivity(a));
  const nba = nextBestAction(apps);
  const first = state.user.name.split(' ')[0];
  const activity = apps
    .flatMap((a) => a.history.map((h) => ({ ...h, app: a })))
    .sort((x, y) => new Date(y.at) - new Date(x.at))
    .slice(0, 6);
  const max = Math.max(1, ...Object.values(s.byStatus));

  if (!apps.length) {
    return (
      <>
        <Welcome user={state.user} />
        <div className="card">
          <EmptyState
            icon="inbox"
            title="No applications yet"
            action={
              <div className="row" style={{ justifyContent: 'center' }}>
                <a className="btn btn-primary" href="#/app/inbox">
                  Paste an application email
                </a>
                <button className="btn btn-secondary" onClick={() => setAdding(true)}>
                  Add one by hand
                </button>
                <button className="btn btn-ghost" onClick={() => dispatch({ type: 'LOAD_SAMPLE' })}>
                  Load sample data
                </button>
              </div>
            }
          >
            Forward or paste an application email and volve. will create the application for you.
          </EmptyState>
        </div>
        {adding && <AddApplicationModal onClose={() => setAdding(false)} />}
      </>
    );
  }

  return (
    <>
      <Welcome user={state.user}>
        <div className="row">
          <a className="btn btn-secondary" href="#/app/inbox">
            <Icon name="inbox" size={16} /> Add from email
          </a>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Add application
          </button>
        </div>
      </Welcome>

      <div className="banner ai" role="note">
        <span className="banner-icon">
          <Icon name="sparkle" size={16} />
        </span>
        <div className="grow stack-sm" style={{ gap: 2 }}>
          <span className="ai-label">Next best action</span>
          <span>{nba.text}</span>
        </div>
        {nba.appId && (
          <a className="btn btn-sm btn-primary" href={`#/app/applications/${nba.appId}`}>
            Open
          </a>
        )}
        {nba.kind === 'jobs' && (
          <a className="btn btn-sm btn-primary" href="#/app/tracker">
            Browse jobs
          </a>
        )}
      </div>

      <div className="grid grid-4">
        <Stat label="Applications" value={s.total} foot={`${s.byStatus.Saved} saved to apply`} />
        <Stat label="Awaiting response" value={s.awaiting} foot="Sent, viewed or no response" />
        <Stat label="Response rate" value={`${s.responseRate}%`} foot={`${s.responded} of ${s.total} heard back`} />
        <Stat label="Follow-ups due" value={s.followUpsDue} foot="10+ days without an update" />
      </div>

      <div className="grid grid-main">
        <div className="card">
          <div className="card-header">
            <h2>Follow-ups due</h2>
            <a href="#/app/follow-ups" className="small">
              View all
            </a>
          </div>
          {due.length === 0 ? (
            <p className="muted">You're all caught up. We'll flag applications here after 10 quiet days.</p>
          ) : (
            <div className="list">
              {due.slice(0, 4).map((a) => (
                <div key={a.id} className="list-item">
                  <div className="grow" style={{ minWidth: 0 }}>
                    <a className="row-link" href={`#/app/applications/${a.id}`}>
                      <div style={{ fontWeight: 600, color: 'var(--forest)' }}>{a.company}</div>
                    </a>
                    <div className="small muted">
                      {a.role} · {daysSinceActivity(a)} days quiet
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                  <a className="btn btn-sm btn-primary" href={`#/app/applications/${a.id}?draft=1`}>
                    Follow up
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2>By status</h2>
          </div>
          <div className="bars" role="list" aria-label="Applications by status">
            {STATUSES.filter((st) => s.byStatus[st] > 0).map((st) => (
              <div className="bar-row" key={st} role="listitem">
                <span>{st}</span>
                <span className="bar-track" aria-hidden="true">
                  <span className={`bar-fill ${STATUS_GROUP[st]}`} style={{ width: `${(s.byStatus[st] / max) * 100}%`, display: 'block' }} />
                </span>
                <span className="num" style={{ textAlign: 'right', fontWeight: 600 }}>
                  {s.byStatus[st]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Recent activity</h2>
          <a href="#/app/tracker/master" className="small">
            All applications
          </a>
        </div>
        <ul className="timeline">
          {activity.map((h, i) => (
            <li key={i}>
              <div className="row-between">
                <span>
                  <a href={`#/app/applications/${h.app.id}`}>
                    <strong>{h.app.company}</strong>
                  </a>{' '}
                  {h.note ? h.note.toLowerCase() : h.from ? `moved to ${h.to}` : `added as ${h.to}`}
                </span>
                <span className="small muted">
                  {h.by === 'ai' ? 'by AI · ' : h.by === 'admin' ? 'by admin · ' : h.by === 'recruiter' ? 'by recruiter · ' : ''}
                  {timeAgo(h.at)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {adding && <AddApplicationModal onClose={() => setAdding(false)} />}
    </>
  );
}
