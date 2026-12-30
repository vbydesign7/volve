import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { StatusBadge, EmptyState, useToast } from '../components/ui.jsx';
import DraftModal from '../components/DraftModal.jsx';
import { useStore, recruiterFor } from '../lib/store.jsx';
import { isFollowUpDue, isFollowUpSoon, daysSinceActivity, FOLLOW_UP_DAYS } from '../lib/rules.js';
import { formatShort } from '../lib/dates.js';

export default function FollowUps() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [drafting, setDrafting] = useState(null);
  const apps = state.applications;
  const due = apps.filter((a) => isFollowUpDue(a)).sort((a, b) => daysSinceActivity(b) - daysSinceActivity(a));
  const soon = apps.filter((a) => isFollowUpSoon(a));
  const snoozed = apps.filter((a) => a.snoozedUntil && new Date(a.snoozedUntil) > new Date());

  const Row = ({ a, actions = true }) => {
    const r = recruiterFor(state, a);
    return (
      <div className="list-item" style={{ alignItems: 'flex-start' }}>
        <div className="grow" style={{ minWidth: 0 }}>
          <a className="row-link" href={`#/app/applications/${a.id}`}>
            <strong style={{ color: 'var(--forest)' }}>{a.company}</strong>
          </a>
          <div className="small muted">
            {a.role} · {daysSinceActivity(a)} days quiet{r ? ` · ${r.name}` : ' · no recruiter contact yet'}
          </div>
        </div>
        <StatusBadge status={a.status} />
        {actions && (
          <div className="row" style={{ gap: 6 }}>
            <button className="btn btn-sm btn-primary" onClick={() => setDrafting(a)}>
              <Icon name="sparkle" size={14} /> Draft
            </button>
            <button className="btn btn-sm btn-secondary" onClick={() => { dispatch({ type: 'SNOOZE', id: a.id, days: 3 }); toast(`Snoozed ${a.company} for 3 days`); }}>
              Snooze 3 d
            </button>
            <button className="btn btn-sm btn-ghost" onClick={() => { dispatch({ type: 'DISMISS_FOLLOW_UP', id: a.id }); toast(`Stopped reminders for ${a.company}`); }}>
              Dismiss
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Follow-ups</h1>
          <p>Active applications with no update for {FOLLOW_UP_DAYS} days. A polite nudge often gets an answer.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2>Due now</h2>
          <span className="chip">{due.length}</span>
        </div>
        {due.length ? due.map((a) => <Row key={a.id} a={a} />) : <EmptyState icon="check" title="You're all caught up">We'll list applications here after {FOLLOW_UP_DAYS} quiet days.</EmptyState>}
      </div>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2>Coming up (next 3 days)</h2>
          </div>
          {soon.length ? soon.map((a) => <Row key={a.id} a={a} actions={false} />) : <p className="muted">Nothing coming up.</p>}
        </div>
        <div className="card">
          <div className="card-header">
            <h2>Snoozed</h2>
          </div>
          {snoozed.length ? (
            snoozed.map((a) => (
              <div key={a.id} className="list-item">
                <div className="grow">
                  <strong>{a.company}</strong>
                  <div className="small muted">Back on {formatShort(a.snoozedUntil)}</div>
                </div>
                <button className="btn btn-sm btn-ghost" onClick={() => dispatch({ type: 'UPDATE_APPLICATION', id: a.id, fields: { snoozedUntil: null } })}>
                  Unsnooze
                </button>
              </div>
            ))
          ) : (
            <p className="muted">Nothing snoozed.</p>
          )}
        </div>
      </div>
      {drafting && <DraftModal app={drafting} onClose={() => setDrafting(null)} />}
    </>
  );
}
