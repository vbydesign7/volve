import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { StatusSelect, Modal, Avatar, EmptyState, useToast } from '../components/ui.jsx';
import DraftModal from '../components/DraftModal.jsx';
import { useStore, recruiterFor } from '../lib/store.jsx';
import { isFollowUpDue, daysSinceActivity, FOLLOW_UP_STATUSES, FOLLOW_UP_DAYS } from '../lib/rules.js';
import { formatDate, timeAgo } from '../lib/dates.js';
import { navigate } from '../lib/router.js';

export default function ApplicationDetail({ id }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const app = state.applications.find((a) => a.id === id);
  const [drafting, setDrafting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notes, setNotes] = useState(app?.notes || '');
  const [nextStep, setNextStep] = useState(app?.nextStep || '');

  useEffect(() => {
    if (window.location.hash.includes('draft=1')) setDrafting(true);
  }, []);

  if (!app) {
    return (
      <div className="card">
        <EmptyState icon="search" title="Application not found" action={<a className="btn btn-primary" href="#/app/tracker/master">Back to the Job tracker</a>}>
          It may have been deleted.
        </EmptyState>
      </div>
    );
  }

  const recruiter = recruiterFor(state, app);
  const due = isFollowUpDue(app);
  const quiet = daysSinceActivity(app);
  const linkedInSearch = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${app.company} recruiter`)}`;
  const saveNotes = () => {
    dispatch({ type: 'UPDATE_APPLICATION', id: app.id, fields: { notes, nextStep } });
    toast('Notes saved');
  };

  return (
    <>
      <a href="#/app/tracker/master" className="small row" style={{ gap: 4, textDecoration: 'none' }}>
        <Icon name="chevronLeft" size={14} /> Job tracker
      </a>
      <div className="page-head">
        <div>
          <h1>{app.company}</h1>
          <p>
            {app.role}
            {app.location ? ` · ${app.location}` : ''} · via {app.source}
          </p>
        </div>
        <div className="row">
          <StatusSelect
            id="detail-status"
            label="Application status"
            value={app.status}
            onChange={(s) => {
              dispatch({ type: 'SET_STATUS', id: app.id, status: s, by: 'user' });
              toast(`Status set to ${s}`);
            }}
          />
          {app.jobUrl && (
            <a className="btn btn-sm btn-secondary" href={app.jobUrl} target="_blank" rel="noreferrer">
              <Icon name="external" size={14} /> Job post
            </a>
          )}
        </div>
      </div>

      {due && (
        <div className="banner warn" role="status">
          <span className="banner-icon">
            <Icon name="bell" size={16} />
          </span>
          <div className="grow">
            <strong>Follow-up due.</strong> No update for {quiet} days. A short, polite note now can move this forward.
          </div>
          <button className="btn btn-sm btn-primary" onClick={() => setDrafting(true)}>
            <Icon name="sparkle" size={14} /> Draft follow-up
          </button>
        </div>
      )}

      <div className="grid grid-main">
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h2>Status history</h2>
              <span className="small muted">{app.statusLocked ? 'You set the status by hand, so AI can only move it forward' : 'AI can update this from your emails'}</span>
            </div>
            <ul className="timeline">
              {[...app.history].reverse().map((h, i) => (
                <li key={i}>
                  <div className="row-between">
                    <strong>{h.note || (h.from ? `${h.from} → ${h.to}` : `Added as ${h.to}`)}</strong>
                    <span className="small muted">{formatDate(h.at)}</span>
                  </div>
                  <span className="small muted">
                    {h.by === 'ai' ? 'Changed by AI from an email' : h.by === 'admin' ? 'Changed by support' : h.by === 'recruiter' ? 'Updated by the recruiter' : 'Changed by you'} · {timeAgo(h.at)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card stack">
            <h2>Notes</h2>
            <div className="field">
              <label htmlFor="next-step">Next step</label>
              <input id="next-step" className="input" value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder="e.g. Prep for panel interview on Friday" />
            </div>
            <div className="field">
              <label htmlFor="notes">Notes</label>
              <textarea id="notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interviewers, salary range, anything to remember" />
            </div>
            <div>
              <button className="btn btn-secondary" onClick={saveNotes}>
                Save notes
              </button>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <h2>Recruiter</h2>
            {recruiter ? (
              <>
                <div className="row">
                  <Avatar name={recruiter.name} large />
                  <div>
                    <div style={{ fontWeight: 600 }}>{recruiter.name}</div>
                    <div className="small muted">{recruiter.title || `Recruiter at ${recruiter.company}`}</div>
                  </div>
                </div>
                <dl className="kv">
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${recruiter.email}`}>{recruiter.email}</a>
                  </dd>
                  {recruiter.linkedin && (
                    <>
                      <dt>LinkedIn</dt>
                      <dd>
                        <a href={recruiter.linkedin} target="_blank" rel="noreferrer">
                          View profile
                        </a>
                      </dd>
                    </>
                  )}
                  <dt>Source</dt>
                  <dd>{recruiter.source === 'email' ? 'From your forwarded email' : 'Business contact directory'}</dd>
                </dl>
              </>
            ) : (
              <>
                <p className="muted">No recruiter contact yet. It's added automatically when a recruiter emails you.</p>
                <a className="btn btn-secondary" href={linkedInSearch} target="_blank" rel="noreferrer">
                  <Icon name="search" size={16} /> Find on LinkedIn
                </a>
              </>
            )}
          </div>

          <div className="card stack">
            <h2>Follow-up</h2>
            {FOLLOW_UP_STATUSES.includes(app.status) ? (
              <>
                <p className="muted">
                  {due
                    ? `Due now: ${quiet} days without an update.`
                    : `Next reminder in ${Math.max(0, FOLLOW_UP_DAYS - quiet)} day${FOLLOW_UP_DAYS - quiet === 1 ? '' : 's'} if nothing changes.`}
                  {app.lastFollowUpAt ? ` Last follow-up ${timeAgo(app.lastFollowUpAt)}.` : ''}
                </p>
                <button className="btn btn-primary" onClick={() => setDrafting(true)}>
                  <Icon name="sparkle" size={16} /> Draft follow-up with AI
                </button>
              </>
            ) : (
              <p className="muted">No follow-up needed for "{app.status}".</p>
            )}
          </div>

          <button className="btn btn-ghost" style={{ color: 'var(--danger)', alignSelf: 'flex-start' }} onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" size={16} /> Delete application
          </button>
        </div>
      </div>

      {drafting && <DraftModal app={app} onClose={() => setDrafting(false)} />}
      {confirmDelete && (
        <Modal
          title="Delete this application?"
          onClose={() => setConfirmDelete(false)}
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  dispatch({ type: 'DELETE_APPLICATION', id: app.id });
                  toast(`Deleted ${app.company}`);
                  navigate('/app/tracker/master');
                }}
              >
                Delete
              </button>
            </>
          }
        >
          <p>
            {app.role} at {app.company} and its history will be removed. This can't be undone.
          </p>
        </Modal>
      )}
    </>
  );
}
