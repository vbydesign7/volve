import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { CopyBox, ConfidenceMeter, StatusBadge, EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { classifyEmail } from '../lib/ai.js';
import { STATUSES, CONFIDENCE_THRESHOLD, findMatchingApplication, canAIChangeStatus } from '../lib/rules.js';
import { timeAgo } from '../lib/dates.js';
import samples from '../data/sampleEmails.json';

function splitEmail(text) {
  const from = (text.match(/^\s*from:\s*(.+)$/im) || [])[1] || '';
  const subject = (text.match(/^\s*subject:\s*(.+)$/im) || [])[1] || '(no subject)';
  const body = text.replace(/^\s*(from|subject|date|to):.*$/gim, '').trim();
  return { from: from.trim(), subject: subject.trim(), body };
}

export default function Inbox() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [edit, setEdit] = useState(null);

  const analyze = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const r = await classifyEmail(text);
    setResult(r);
    setEdit({ company: r.company || '', role: r.role || '', status: r.status || 'Sent' });
    setBusy(false);
  };

  const match = edit ? findMatchingApplication(state.applications, { company: edit.company, role: edit.role }) : null;
  const edited = result && edit && (edit.company !== (result.company || '') || edit.role !== (result.role || '') || edit.status !== result.status);
  const confident = result && result.status && result.confidence >= CONFIDENCE_THRESHOLD && result.company;
  const lockBlocked = match && !edited && result?.status && !canAIChangeStatus(match, result.status);

  const confirm = () => {
    const meta = splitEmail(text);
    const email = { ...meta, receivedAt: new Date().toISOString(), parsed: { ...result, ...edit } };
    if (!edit.company.trim()) {
      toast('Add the company name first', 'error');
      return;
    }
    // Unedited, confident AI result → AI change (respects your manual status lock).
    // Edited or low-confidence → you confirmed it, so it's applied as your choice.
    if (confident && !edited) dispatch({ type: 'INGEST_EMAIL', email, by: 'ai' });
    else dispatch({ type: 'INGEST_EMAIL', email: { ...email, parsed: { ...email.parsed, confidence: 1 } }, by: 'user', force: true });
    toast(match ? `Updated ${edit.company}` : `Added ${edit.company} to your Job tracker`);
    setText('');
    setResult(null);
    setEdit(null);
  };
  const toReview = () => {
    const meta = splitEmail(text);
    dispatch({ type: 'INGEST_EMAIL', email: { ...meta, receivedAt: new Date().toISOString(), parsed: { ...result, confidence: 0 } } });
    toast('Sent to review');
    setText('');
    setResult(null);
  };

  const recent = state.emails.filter((e) => e.state !== 'discarded').slice(0, 8);
  const review = state.emails.filter((e) => e.state === 'needs_review');

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Inbox</h1>
          <p>Forward or paste an application email. AI reads it and updates the right application.</p>
        </div>
      </div>

      <div className="grid grid-main">
        <div className="card stack">
          <div className="row-between">
            <h2>Paste an email</h2>
            <div className="row" style={{ gap: 6 }}>
              <span className="small muted">Try a sample:</span>
              {samples.map((s) => (
                <button key={s.label} className="btn btn-sm btn-ghost" onClick={() => { setText(s.text); setResult(null); }}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="email-text" className="sr-only">
              Email text
            </label>
            <textarea
              id="email-text"
              className="textarea"
              style={{ minHeight: 200, fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13 }}
              placeholder={'From: Recruiter Name <name@company.com>\nSubject: Your application\n\nPaste the full email here…'}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="row">
            <button className="btn btn-primary" onClick={analyze} disabled={busy || !text.trim()}>
              {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="sparkle" size={16} />} {busy ? 'Reading email…' : 'Read with AI'}
            </button>
            {text && (
              <button className="btn btn-ghost" onClick={() => { setText(''); setResult(null); }}>
                Clear
              </button>
            )}
          </div>

          {result && edit && (
            <div className="card" style={{ background: 'var(--cloud)' }} aria-live="polite">
              <div className="row-between" style={{ marginBottom: 12 }}>
                <span className="ai-label">
                  <Icon name="sparkle" size={14} /> {result.source === 'ai' ? 'AI suggestion (Claude)' : 'Suggestion (built-in rules)'}
                </span>
                <ConfidenceMeter value={result.confidence} />
              </div>
              {result.summary && <p style={{ marginBottom: 12 }}>{result.summary}</p>}
              <div className="grid grid-2">
                <div className="field">
                  <label htmlFor="r-company">Company</label>
                  <input id="r-company" className="input" value={edit.company} onChange={(e) => setEdit({ ...edit, company: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="r-role">Job title</label>
                  <input id="r-role" className="input" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="r-status">Status</label>
                  <select id="r-status" className="select" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <span className="label">Sender</span>
                  <span className="small" style={{ paddingTop: 8 }}>
                    {result.senderName || '—'} {result.senderEmail ? `<${result.senderEmail}>` : ''}
                  </span>
                </div>
              </div>
              <hr className="divider" />
              <p className="small">
                {match ? (
                  <>
                    Matches <strong>{match.company}</strong> · {match.role} (now <StatusBadge status={match.status} />).
                  </>
                ) : (
                  'No matching application: a new one will be created.'
                )}
                {lockBlocked && ' You set that status by hand, so AI will keep it unless you change the status above.'}
                {!confident && !edited && ' AI isn\u2019t sure, so please check the fields before confirming.'}
              </p>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn btn-primary" onClick={confirm}>
                  <Icon name="check" size={16} /> {match ? 'Confirm and update' : 'Confirm and add'}
                </button>
                <button className="btn btn-secondary" onClick={toReview}>
                  Send to review
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card stack-sm">
            <h2>Your forwarding address</h2>
            <p className="small muted">Emails sent here are read automatically once the inbound service is connected (Phase 1 back end).</p>
            <CopyBox value={state.user.forwardingAddress} />
          </div>
          <div className="card stack-sm">
            <div className="row-between">
              <h2>Needs review</h2>
              <span className="chip">{review.length}</span>
            </div>
            {review.length === 0 ? (
              <p className="small muted">Nothing waiting. Emails the AI isn't sure about land here.</p>
            ) : (
              review.map((e) => <ReviewItem key={e.id} email={e} />)
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Recent emails</h2>
        </div>
        {recent.length === 0 ? (
          <EmptyState icon="mail" title="No emails yet">Paste one above to see AI at work.</EmptyState>
        ) : (
          <div className="list">
            {recent.map((e) => (
              <div key={e.id} className="list-item">
                <Icon name="mail" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{e.subject}</div>
                  <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {e.from} · {timeAgo(e.receivedAt)} {e.note ? `· ${e.note}` : ''}
                  </div>
                </div>
                {e.state === 'needs_review' ? <span className="chip chip-warn">Needs review</span> : e.parsed?.status ? <StatusBadge status={e.parsed.status} /> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function ReviewItem({ email }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [status, setStatus] = useState(email.parsed?.status || 'Recruiter Screen');
  const [company, setCompany] = useState(email.parsed?.company || '');
  return (
    <div className="stack-sm" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
      <div style={{ fontWeight: 600 }}>{email.subject}</div>
      <div className="small muted">{email.from}</div>
      <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{email.body.slice(0, 180)}{email.body.length > 180 ? '…' : ''}</p>
      <div className="row">
        <label className="sr-only" htmlFor={`rv-c-${email.id}`}>Company</label>
        <input id={`rv-c-${email.id}`} className="input" style={{ flex: '1 1 140px' }} placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
        <label className="sr-only" htmlFor={`rv-s-${email.id}`}>Status</label>
        <select id={`rv-s-${email.id}`} className="select" style={{ flex: '1 1 140px' }} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="row">
        <button className="btn btn-sm btn-primary" disabled={!company.trim()} onClick={() => { dispatch({ type: 'RESOLVE_EMAIL', id: email.id, fields: { status, company: company.trim() }, by: 'user' }); toast('Applied'); }}>
          Apply
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => dispatch({ type: 'DISCARD_EMAIL', id: email.id })}>
          Not job-related
        </button>
      </div>
    </div>
  );
}
