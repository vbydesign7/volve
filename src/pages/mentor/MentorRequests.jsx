import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, Modal, useToast } from '../../components/ui.jsx';
import { timeAgo } from '../../lib/dates.js';
import { upcomingSlots, etLabel } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

const DECLINE = "Thank you for reaching out. I'm not the best fit for this request right now, so I've passed it back to volve. to match you with another mentor. Wishing you the best with your search.";

/** Requests from the mentorship form: accept by booking a slot from your availability, or decline kindly. */
export default function MentorRequests() {
  const { state, dispatch, mentorId, availability, mentees, me } = useMentor();
  const toast = useToast();
  const [tab, setTab] = useState('new');
  const [accepting, setAccepting] = useState(null);
  const [declining, setDeclining] = useState(null);
  const [slot, setSlot] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [reply, setReply] = useState('');
  const [declineText, setDeclineText] = useState(DECLINE);
  const mine = state.mentorRequests.filter((r) => r.mentorId === mentorId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const list = mine.filter((r) => (tab === 'new' ? r.state === 'requested' : r.state !== 'requested'));
  const booked = mentees.flatMap((m) => m.sessions.filter((s) => s.status === 'scheduled').map((s) => s.at));
  const slots = upcomingSlots(availability, { minutes: 30, booked }).slice(0, 12);
  const overdue = (r) => Date.now() - new Date(r.createdAt) > 48 * 36e5;

  const accept = () => {
    dispatch({ type: 'MENTOR_RESPOND', id: accepting.id, state: 'accepted', sessionAt: slot, minutes, proposedTime: etLabel(slot), reply: reply.trim() });
    toast(`Booked ${accepting.seekerName.split(' ')[0]} for ${etLabel(slot)}. A video room is ready.`);
    setAccepting(null); setSlot(''); setReply('');
  };
  const decline = () => {
    dispatch({ type: 'MENTOR_RESPOND', id: declining.id, state: 'declined', reply: declineText.trim(), rematch: true });
    toast('Declined. The request goes back to matching with your note.');
    setDeclining(null); setDeclineText(DECLINE);
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Requests</h1><p>People asking for your help. Try to reply within 48 hours; declining kindly is better than silence.</p></div>
      </div>
      <div className="segmented tracker-tabs" role="tablist" aria-label="Request lists">
        <button role="tab" aria-selected={tab === 'new'} aria-pressed={tab === 'new'} onClick={() => setTab('new')}>New ({mine.filter((r) => r.state === 'requested').length})</button>
        <button role="tab" aria-selected={tab === 'done'} aria-pressed={tab === 'done'} onClick={() => setTab('done')}>Answered ({mine.filter((r) => r.state !== 'requested').length})</button>
      </div>
      {list.length === 0 ? (
        <div className="card"><EmptyState icon="inbox" title={tab === 'new' ? 'No new requests' : 'Nothing answered yet'}>{tab === 'new' ? 'When a job seeker picks you in the mentorship form, the request shows up here.' : 'Requests you accept or decline appear here.'}</EmptyState></div>
      ) : (
        <div className="stack">
          {list.map((r) => (
            <article key={r.id} className={`card stack-sm${r.state === 'requested' && overdue(r) ? ' overdue' : ''}`}>
              <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <Avatar name={r.seekerName} large />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row-between" style={{ gap: 8 }}>
                    <strong>{r.seekerName}</strong>
                    <span className={`small ${r.state === 'requested' && overdue(r) ? 'warn-text' : 'muted'}`}>{timeAgo(r.createdAt)}{r.state === 'requested' && overdue(r) ? ' · past 48 h' : ''}</span>
                  </div>
                  {r.details?.currentRole && <div className="small muted">{r.details.currentRole}</div>}
                </div>
              </div>
              {r.details && (
                <div className="row" style={{ gap: 6 }}>
                  <span className="chip">{r.details.field}</span>
                  {r.details.level && <span className="chip chip-outline">{r.details.level}</span>}
                  {r.details.format && <span className="chip chip-outline">{r.details.format}</span>}
                  {r.details.frequency && <span className="chip chip-outline">{r.details.frequency}</span>}
                </div>
              )}
              <p className="request-goal">{r.details?.goal || r.message}</p>
              {r.details?.availability && <span className="small muted"><Icon name="clock" size={12} /> Prefers {r.details.availability}</span>}
              {r.state === 'requested' ? (
                <div className="row">
                  <button className="btn btn-primary" onClick={() => { setAccepting(r); setSlot(slots[0] || ''); }}><Icon name="calendar" size={16} /> Accept and book</button>
                  <button className="btn btn-ghost" onClick={() => setDeclining(r)}>Decline</button>
                </div>
              ) : (
                <span className="small">{r.state === 'accepted' ? <><Icon name="check" size={12} /> Accepted{r.proposedTime ? ` · first session ${r.proposedTime}` : ''}</> : <span className="muted">Declined and passed back to matching</span>}</span>
              )}
            </article>
          ))}
        </div>
      )}
      <p className="small muted">You're paid for your time and advice, never for referrals. Refer only through your employer's normal program.</p>

      {accepting && (
        <Modal title={`Book a session with ${accepting.seekerName}`} onClose={() => setAccepting(null)} large
          actions={<><button className="btn btn-ghost" onClick={() => setAccepting(null)}>Cancel</button><button className="btn btn-primary" disabled={!slot} onClick={accept}>Accept and book</button></>}>
          {slots.length === 0 ? (
            <p>You have no open slots in the next two weeks. <a href="#/mentor/calendar">Add availability</a> first.</p>
          ) : (
            <fieldset className="stack-sm">
              <legend className="strong">Pick a time from your availability (Eastern)</legend>
              <div className="slot-grid">
                {slots.map((s) => (
                  <label key={s} className={`slot${slot === s ? ' selected' : ''}`}>
                    <input type="radio" name="slot" value={s} checked={slot === s} onChange={() => setSlot(s)} />
                    {etLabel(s)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="grid grid-2" style={{ marginTop: 12 }}>
            <div className="field">
              <label htmlFor="acc-min">Length</label>
              <select id="acc-min" className="select" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>
            </div>
            <div className="field"><label htmlFor="acc-where">Where</label><input id="acc-where" className="input" value="volve. video room (link in both calendars)" readOnly /></div>
          </div>
          <div className="field"><label htmlFor="acc-note">Note to {accepting.seekerName.split(' ')[0]} (optional)</label><textarea id="acc-note" className="textarea" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Bring your résumé and one job post you're excited about." /></div>
        </Modal>
      )}
      {declining && (
        <Modal title={`Decline ${declining.seekerName}'s request`} onClose={() => setDeclining(null)}
          actions={<><button className="btn btn-ghost" onClick={() => setDeclining(null)}>Cancel</button><button className="btn btn-primary" onClick={decline}>Decline and pass on</button></>}>
          <p className="small muted" style={{ marginTop: 0 }}>{declining.seekerName.split(' ')[0]} gets this note and is matched with another mentor in {declining.details?.field || 'the field'}.</p>
          <label className="sr-only" htmlFor="dec-text">Message</label>
          <textarea id="dec-text" className="textarea" rows={5} value={declineText} onChange={(e) => setDeclineText(e.target.value)} />
        </Modal>
      )}
    </>
  );
}
