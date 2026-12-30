import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, Modal, StatusSelect, StatusBadge, useToast } from '../../components/ui.jsx';
import Profile from '../../components/Profile.jsx';
import { useStore } from '../../lib/store.jsx';
import { navigate } from '../../lib/router.js';
import { daysBetween } from '../../lib/rules.js';
import { isOpen, isWaiting, declineTemplate } from '../../lib/recruiting.js';

/** Change a candidate's status: volve. members see it in their Job tracker, marked "Updated by the recruiter". */
export function useCandidateActions() {
  const { dispatch } = useStore();
  const toast = useToast();
  const setStatus = (c, status, quiet = false) => {
    if (c.source === 'volve') dispatch({ type: 'ON_BEHALF', email: c.email, action: { type: 'SET_STATUS', id: c.appId, status, by: 'recruiter' } });
    else dispatch({ type: 'CANDIDATE_STATUS', id: c.id, status });
    if (!quiet) toast(`${c.name} now sees "${status}"`);
  };
  const message = (c, text) => dispatch({ type: 'SEND_DIRECT', to: { key: c.key, name: c.name, role: c.headline }, text });
  const openChat = (c) => {
    navigate(`/recruiter/messages?to=${encodeURIComponent(c.key)}&name=${encodeURIComponent(c.name)}&role=${encodeURIComponent(c.headline || '')}`);
  };
  return { setStatus, message, openChat };
}

export function DaysChip({ c }) {
  const d = daysBetween(c.updatedAt);
  if (isWaiting(c)) return <span className="chip chip-warn" title="No update for 10+ days">{d} days · update</span>;
  return <span className="small muted">{d === 0 ? 'Today' : `${d} day${d === 1 ? '' : 's'}`}</span>;
}

/** Candidate details: status, profile (for volve. members), message. */
export function CandidateModal({ c, onClose }) {
  const { state } = useStore();
  const { setStatus, openChat } = useCandidateActions();
  const account = c.source === 'volve' ? state.accounts[c.email] : null;
  return (
    <Modal title={c.name} onClose={onClose} large>
      {account ? (
        <div style={{ margin: '-20px -20px 0' }}><Profile person={account} /></div>
      ) : (
        <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
          <Avatar name={c.name} large />
          <div><strong>{c.name}</strong><div className="small">{c.headline}</div><div className="small muted">{c.location}</div></div>
        </div>
      )}
      <div className="candidate-facts">
        <div><span className="small muted">Applied for</span><strong>{c.role}</strong></div>
        <div><span className="small muted">Applied</span><strong>{new Date(c.appliedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</strong></div>
        <div><span className="small muted">Last update</span><DaysChip c={c} /></div>
        <div><span className="small muted">Source</span><strong>{c.source === 'volve' ? 'volve. member' : 'Applicant'}</strong></div>
      </div>
      {c.skills?.length > 0 && <div className="row" style={{ gap: 6 }}>{c.skills.map((s) => <span key={s} className="chip chip-outline">{s}</span>)}</div>}
      <div className="row-between" style={{ gap: 12, marginTop: 8 }}>
        <StatusSelect id={`cm-${c.id}`} label={`Status for ${c.name}`} value={c.status} onChange={(s) => setStatus(c, s)} />
        <button className="btn btn-primary" onClick={() => { onClose(); openChat(c); }}><Icon name="message" size={16} /> Message {c.name.split(' ')[0]}</button>
      </div>
      <p className="small muted" style={{ margin: 0 }}>The candidate sees only their status and your messages. Notes, other applicants and other companies stay private.</p>
    </Modal>
  );
}

/** Close the loop: decline several candidates at once with a short, respectful message so nobody is left waiting. */
export function CloseLoopModal({ cands, company, onClose }) {
  const toast = useToast();
  const { setStatus, message } = useCandidateActions();
  const open = cands.filter(isOpen);
  const [picked, setPicked] = useState(() => new Set(open.filter((c) => isWaiting(c)).map((c) => c.id)));
  const [text, setText] = useState(declineTemplate(company, '{role}'));
  const toggle = (id) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const send = () => {
    const list = open.filter((c) => picked.has(c.id));
    list.forEach((c) => { setStatus(c, 'Rejected', true); message(c, text.replaceAll('{role}', c.role)); });
    toast(`Closed the loop with ${list.length} candidate${list.length === 1 ? '' : 's'}`);
    onClose();
  };
  return (
    <Modal title="Close the loop" onClose={onClose} large
      actions={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!picked.size} onClick={send}>Decline {picked.size} and notify</button></>}>
      <p className="small muted" style={{ marginTop: 0 }}>Choose the candidates you're passing on. Each gets this message and their status changes to Rejected. Candidates waiting 10+ days are pre-selected.</p>
      <ul className="pick-list">
        {open.map((c) => (
          <li key={c.id}>
            <label className="row" style={{ gap: 10, flexWrap: 'nowrap', cursor: 'pointer' }}>
              <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
              <Avatar name={c.name} src={c.photo} size={28} />
              <span className="grow"><strong>{c.name}</strong> <span className="small muted">· {c.role}</span></span>
              <StatusBadge status={c.status} />
              <DaysChip c={c} />
            </label>
          </li>
        ))}
      </ul>
      <div className="field">
        <label htmlFor="cl-msg">Message ({'{role}'} is replaced with each candidate's role)</label>
        <textarea id="cl-msg" className="textarea" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    </Modal>
  );
}
