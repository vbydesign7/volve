import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, Modal, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import mentors from '../data/mentors.json';

export default function Mentors() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [type, setType] = useState('all');
  const [asking, setAsking] = useState(null);
  const [message, setMessage] = useState('');
  const requested = new Set(state.mentorRequests.map((r) => r.mentorId));
  const list = mentors.filter((m) => type === 'all' || m.type === type);

  const send = () => {
    dispatch({ type: 'REQUEST_MENTOR', mentorId: asking.id, message: message.trim() });
    toast(`Request sent to ${asking.name.split(' ')[0]}`);
    setAsking(null);
    setMessage('');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mentors</h1>
          <p>People who made the move you're making. You pay for their time and advice, never for referrals.</p>
        </div>
        <div className="segmented" role="group" aria-label="Mentor type">
          {[['all', 'All'], ['near-peer', 'Near-peer'], ['senior', 'Senior']].map(([k, v]) => (
            <button key={k} aria-pressed={type === k} onClick={() => setType(k)}>{v}</button>
          ))}
        </div>
      </div>
      <div className="banner neutral small">
        <span className="banner-icon"><Icon name="users" size={16} /></span>
        <span><strong>Near-peer mentors</strong> switched roles 1–3 years ago and run small group sessions. <strong>Senior mentors</strong> host monthly office hours and portfolio reviews. Booking, video and payments arrive in Phase 2; requests are saved now.</span>
      </div>
      <div className="grid grid-3">
        {list.map((m) => (
          <article key={m.id} className="card stack-sm">
            <div className="row">
              <Avatar name={m.name} large />
              <div>
                <h3>{m.name}</h3>
                <span className="small muted">{m.currentRole}</span>
              </div>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <span className="chip">{m.type === 'senior' ? 'Senior mentor' : 'Near-peer'}</span>
              <span className="chip chip-outline">{m.industry}</span>
            </div>
            <p className="small"><span className="muted">Switched from:</span> {m.previousRole}</p>
            <p className="small muted">{m.bio}</p>
            <div className="row small" style={{ gap: 12 }}>
              <span className="row" style={{ gap: 4 }}><span className="stars"><Icon name="star" size={14} fill="currentColor" /></span><strong className="num">{m.rating}</strong></span>
              <span><strong className="num">{m.placements}</strong> mentees hired</span>
            </div>
            {requested.has(m.id) ? (
              <span className="chip" style={{ alignSelf: 'flex-start' }}><Icon name="check" size={12} /> Request sent</span>
            ) : (
              <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAsking(m)}>Request a session</button>
            )}
          </article>
        ))}
      </div>
      {asking && (
        <Modal
          title={`Request a session with ${asking.name}`}
          onClose={() => setAsking(null)}
          actions={<><button className="btn btn-ghost" onClick={() => setAsking(null)}>Cancel</button><button className="btn btn-primary" onClick={send} disabled={!message.trim()}>Send request</button></>}
        >
          <div className="field">
            <label htmlFor="mentor-msg">What would you like help with?</label>
            <textarea id="mentor-msg" className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`e.g. I'm moving from operations into ${state.user.targetRole || 'product'} and would love feedback on my case study.`} />
            <span className="hint">Your application progress is shared only if you turn that on in Settings.</span>
          </div>
        </Modal>
      )}
    </>
  );
}
