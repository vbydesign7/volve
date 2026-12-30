import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, Modal, useToast } from '../../components/ui.jsx';
import { navigate } from '../../lib/router.js';
import { etLabel, oneToOneRoom, joinWindow, upcomingSlots } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

/** Mentees: one card each with goals, shared job-search progress, private notes, sessions and "mark as hired". */
export default function Mentees() {
  const { dispatch, mentees, availability } = useMentor();
  const toast = useToast();
  const [tab, setTab] = useState('active');
  const [noteFor, setNoteFor] = useState(null);
  const [note, setNote] = useState('');
  const [goalText, setGoalText] = useState({});
  const [booking, setBooking] = useState(null);
  const list = mentees.filter((m) => (tab === 'active' ? !m.hired : m.hired));
  const booked = mentees.flatMap((m) => m.sessions.filter((s) => s.status === 'scheduled').map((s) => s.at));

  const setGoals = (m, goals) => dispatch({ type: 'MENTORSHIP_UPDATE', id: m.request.id, fields: { goals } });
  const message = (m) => navigate(`/mentor/connections?to=${encodeURIComponent(m.request.seekerEmail)}`);

  return (
    <>
      <div className="page-head"><div><h1>Mentees</h1><p>Goals, progress and private notes for everyone you mentor.</p></div></div>
      <div className="segmented tracker-tabs" role="tablist" aria-label="Mentee lists">
        <button role="tab" aria-selected={tab === 'active'} aria-pressed={tab === 'active'} onClick={() => setTab('active')}>Active ({mentees.filter((m) => !m.hired).length})</button>
        <button role="tab" aria-selected={tab === 'hired'} aria-pressed={tab === 'hired'} onClick={() => setTab('hired')}>Hired ({mentees.filter((m) => m.hired).length})</button>
      </div>
      {list.length === 0 ? <div className="card"><EmptyState icon="users" title={tab === 'active' ? 'No active mentees' : 'No hires yet'}>{tab === 'active' ? 'Accept a request to start mentoring.' : 'Mark a mentee as hired when they land a role.'}</EmptyState></div> : (
        <div className="grid grid-2">
          {list.map((m) => {
            const r = m.request;
            const next = m.sessions.filter((s) => s.status === 'scheduled').sort((a, b) => new Date(a.at) - new Date(b.at))[0];
            const done = m.sessions.filter((s) => s.status === 'done').length;
            const goalsDone = m.goals.filter((g) => g.done).length;
            return (
              <article key={r.id} className="card stack-sm mentee-card">
                <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <Avatar name={r.seekerName} src={m.account?.photo} large />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row-between" style={{ gap: 8 }}><h3 style={{ margin: 0 }}>{r.seekerName}</h3>{m.hired && <span className="chip"><Icon name="check" size={12} /> Hired</span>}</div>
                    <div className="small muted">{r.details?.currentRole} → {r.details?.field}</div>
                    <div className="small muted">{done} session{done === 1 ? '' : 's'} held{r.details?.level ? ` · ${r.details.level}` : ''}</div>
                  </div>
                </div>

                <div className="mentee-progress">
                  {m.progress ? (
                    <>
                      <div><strong className="num">{m.progress.applications}</strong><span className="small muted">applications</span></div>
                      <div><strong className="num">{m.progress.interviews}</strong><span className="small muted">interviews</span></div>
                      <div><strong className="num">{m.progress.offers}</strong><span className="small muted">offers</span></div>
                    </>
                  ) : <span className="small muted"><Icon name="shield" size={12} /> {r.seekerName.split(' ')[0]} hasn't shared job-search progress.</span>}
                </div>

                <div>
                  <div className="row-between"><strong className="small">Goals ({goalsDone}/{m.goals.length})</strong></div>
                  <ul className="goal-list">
                    {m.goals.map((g) => (
                      <li key={g.id}>
                        <label className="row" style={{ gap: 8, flexWrap: 'nowrap', cursor: 'pointer' }}>
                          <input type="checkbox" checked={g.done} onChange={() => setGoals(m, m.goals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)))} />
                          <span className={g.done ? 'done' : ''}>{g.text}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <form className="row" style={{ gap: 6, flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); const t = (goalText[r.id] || '').trim(); if (!t) return; setGoals(m, [...m.goals, { id: `g${Date.now()}`, text: t, done: false }]); setGoalText({ ...goalText, [r.id]: '' }); }}>
                    <label className="sr-only" htmlFor={`goal-${r.id}`}>Add a goal</label>
                    <input id={`goal-${r.id}`} className="input" placeholder="Add a goal" value={goalText[r.id] || ''} onChange={(e) => setGoalText({ ...goalText, [r.id]: e.target.value })} />
                    <button className="btn btn-sm btn-secondary" type="submit" aria-label="Add goal"><Icon name="plus" size={14} /></button>
                  </form>
                </div>

                {m.notes[0] && <div className="note-preview"><span className="small strong">Latest private note</span><p className="small" style={{ margin: 0 }}>{m.notes[0].text}</p></div>}

                <div className="row-between" style={{ gap: 8, marginTop: 'auto' }}>
                  {next ? (
                    <a className={`btn btn-sm ${joinWindow(next.at, next.minutes) === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/mentor/room/${encodeURIComponent(oneToOneRoom(r.id, next.id))}`}>
                      <Icon name="video" size={14} /> {etLabel(next.at)}
                    </a>
                  ) : !m.hired ? <button className="btn btn-sm btn-secondary" onClick={() => setBooking(m)}><Icon name="calendar" size={14} /> Book next session</button> : <span />}
                  <div className="row" style={{ gap: 4 }}>
                    <button className="btn btn-sm btn-ghost" onClick={() => setNoteFor(m)}><Icon name="pen" size={14} /> Note</button>
                    <button className="btn btn-sm btn-ghost" onClick={() => message(m)}><Icon name="message" size={14} /> Message</button>
                    {!m.hired && <button className="btn btn-sm btn-ghost" onClick={() => { dispatch({ type: 'MENTORSHIP_UPDATE', id: r.id, fields: { hired: true } }); toast(`Congratulations to ${r.seekerName.split(' ')[0]}!`); }}>Mark hired</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {noteFor && (
        <Modal title={`Private notes · ${noteFor.request.seekerName}`} onClose={() => setNoteFor(null)}
          actions={<><button className="btn btn-ghost" onClick={() => setNoteFor(null)}>Close</button><button className="btn btn-primary" disabled={!note.trim()} onClick={() => { dispatch({ type: 'ADD_MENTOR_NOTE', id: noteFor.request.id, text: note }); setNote(''); toast('Note saved'); setNoteFor(null); }}>Save note</button></>}>
          <p className="small muted" style={{ marginTop: 0 }}>Only you can see these notes.</p>
          <label className="sr-only" htmlFor="m-note">New note</label>
          <textarea id="m-note" className="textarea" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you discussed and the agreed next step" />
          <ul className="note-list">{noteFor.notes.map((n) => <li key={n.id}><span className="small muted">{new Date(n.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span> {n.text}</li>)}</ul>
        </Modal>
      )}
      {booking && (() => {
        const slots = upcomingSlots(availability, { booked }).slice(0, 9);
        return (
          <Modal title={`Book a session with ${booking.request.seekerName}`} onClose={() => setBooking(null)}>
            {slots.length === 0 ? <p>No open slots. <a href="#/mentor/calendar">Add availability</a>.</p> : (
              <div className="slot-grid">{slots.map((s) => <button key={s} className="slot" onClick={() => { dispatch({ type: 'SCHEDULE_SESSION', id: booking.request.id, at: s, minutes: 30 }); toast(`Booked ${etLabel(s)}`); setBooking(null); }}>{etLabel(s)}</button>)}</div>
            )}
          </Modal>
        );
      })()}
    </>
  );
}
