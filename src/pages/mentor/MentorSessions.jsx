import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, Modal, useToast } from '../../components/ui.jsx';
import { seekerBuckets } from '../../lib/store.jsx';
import { etLabel, etInstant, joinWindow, groupRoom } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

const TOPICS = ['Career switch', 'Interviews', 'Networking', 'Career growth', 'Portfolio', 'Offers', 'AI & tools'];

/** Group sessions: propose one (it appears on job seekers' Mentorship group sessions page), see who's booked, join the video room. */
export default function MentorSessions() {
  const { state, dispatch, mentorId, groupSessions } = useMentor();
  const toast = useToast();
  const [proposing, setProposing] = useState(false);
  const [msgFor, setMsgFor] = useState(null);
  const [msg, setMsg] = useState('');
  const blank = { title: '', topic: 'Career switch', date: '', time: '19:00', minutes: 60, capacity: 20, description: '' };
  const [f, setF] = useState(blank);
  const [touched, setTouched] = useState(false);
  const buckets = seekerBuckets(state);
  const attendees = (s) => buckets.filter((b) => (b.data.sessions || []).includes(s.id)).map((b) => ({ key: b.email, name: b.account.name, photo: b.account.photo }));
  const now = new Date();
  const upcoming = groupSessions.filter((s) => new Date(s.start).getTime() + s.minutes * 60000 > now.getTime());
  const past = groupSessions.filter((s) => !upcoming.includes(s));

  const errors = { title: f.title.trim().length < 6 && 'Add a title', date: !f.date && 'Pick a date', description: f.description.trim().length < 20 && 'Describe the session in a sentence or two' };
  const propose = (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    const [y, m, d] = f.date.split('-').map(Number);
    const [hh, mm] = f.time.split(':').map(Number);
    dispatch({ type: 'PROPOSE_GROUP_SESSION', session: { mentorId, title: f.title.trim(), topic: f.topic, start: etInstant(y, m, d, hh, mm).toISOString(), minutes: Number(f.minutes), capacity: Number(f.capacity), level: 'All levels', description: f.description.trim() } });
    toast('Session published. Job seekers can reserve seats now.');
    setF(blank); setTouched(false); setProposing(false);
  };
  const sendAll = () => {
    attendees(msgFor).forEach((a) => dispatch({ type: 'SEND_DIRECT', to: { key: a.key, name: a.name, role: 'Session attendee' }, text: msg }));
    toast(`Message sent to ${attendees(msgFor).length} attendee${attendees(msgFor).length === 1 ? '' : 's'}`);
    setMsgFor(null); setMsg('');
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const Card = ({ s, isPast }) => {
    const people = attendees(s);
    const seats = (s.taken || 0) + people.length;
    const w = joinWindow(s.start, s.minutes);
    return (
      <article className="card stack-sm">
        <div className="row-between" style={{ gap: 8 }}>
          <span className="chip"><Icon name="calendar" size={12} /> {etLabel(s.start)} · {s.minutes} min</span>
          <span className="chip chip-outline">{s.topic}</span>
        </div>
        <h3 style={{ margin: 0 }}>{s.title}</h3>
        <p className="small muted" style={{ margin: 0 }}>{s.description}</p>
        <div className="row small" style={{ gap: 8 }}>
          <strong className="num">{seats}</strong><span className="muted">of {s.capacity} seats booked</span>
          {people.length > 0 && <span className="avatar-stack">{people.slice(0, 5).map((p) => <Avatar key={p.key} name={p.name} src={p.photo} size={24} />)}</span>}
        </div>
        {!isPast && (
          <div className="row" style={{ gap: 8 }}>
            <a className={`btn btn-sm ${w === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/mentor/room/${encodeURIComponent(groupRoom(s.id))}`}><Icon name="video" size={14} /> {w === 'open' ? 'Start session' : 'Open room'}</a>
            <button className="btn btn-sm btn-ghost" disabled={!people.length} onClick={() => { setMsgFor(s); setMsg(`Hi all, looking forward to "${s.title}" on ${etLabel(s.start)}. Join from the Sessions page about 5 minutes early to test your camera.`); }}><Icon name="message" size={14} /> Message attendees</button>
            {s.proposed && <button className="btn btn-sm btn-ghost" onClick={() => { dispatch({ type: 'CANCEL_GROUP_SESSION', id: s.id }); toast('Session cancelled'); }}>Cancel</button>}
          </div>
        )}
      </article>
    );
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Group sessions</h1><p>Host a live video session for several job seekers at once. Published sessions appear on their Group sessions page.</p></div>
        <button className="btn btn-primary" onClick={() => setProposing(true)}><Icon name="plus" size={16} /> New session</button>
      </div>
      <h2>Upcoming ({upcoming.length})</h2>
      {upcoming.length === 0 ? <div className="card"><EmptyState icon="calendar" title="No upcoming sessions">Create one: small groups of 6–30 work well.</EmptyState></div> : <div className="grid grid-2">{upcoming.map((s) => <Card key={s.id} s={s} />)}</div>}
      {past.length > 0 && <><h2>Past ({past.length})</h2><div className="grid grid-2">{past.map((s) => <Card key={s.id} s={s} isPast />)}</div></>}

      {proposing && (
        <Modal title="New group session" onClose={() => setProposing(false)} large
          actions={<><button className="btn btn-ghost" onClick={() => setProposing(false)}>Cancel</button><button className="btn btn-primary" onClick={propose}>Publish session</button></>}>
          <form className="stack" onSubmit={propose} noValidate>
            <div className="field"><label htmlFor="gs-title">Title *</label><input id="gs-title" className="input" value={f.title} onChange={set('title')} placeholder="e.g. From operations to product: Q&A" />{touched && errors.title && <span className="error-text">{errors.title}</span>}</div>
            <div className="grid grid-2">
              <div className="field"><label htmlFor="gs-topic">Topic</label><select id="gs-topic" className="select" value={f.topic} onChange={set('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div className="field"><label htmlFor="gs-cap">Seats</label><input id="gs-cap" className="input" type="number" min="2" max="50" value={f.capacity} onChange={set('capacity')} /></div>
              <div className="field"><label htmlFor="gs-date">Date *</label><input id="gs-date" className="input" type="date" value={f.date} onChange={set('date')} />{touched && errors.date && <span className="error-text">{errors.date}</span>}</div>
              <div className="field"><label htmlFor="gs-time">Start time (Eastern)</label><input id="gs-time" className="input" type="time" step="900" value={f.time} onChange={set('time')} /></div>
              <div className="field"><label htmlFor="gs-min">Length</label><select id="gs-min" className="select" value={f.minutes} onChange={set('minutes')}>{[30, 45, 60, 75, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></div>
            </div>
            <div className="field"><label htmlFor="gs-desc">What will people get out of it? *</label><textarea id="gs-desc" className="textarea" rows={3} value={f.description} onChange={set('description')} />{touched && errors.description && <span className="error-text">{errors.description}</span>}</div>
          </form>
        </Modal>
      )}
      {msgFor && (
        <Modal title={`Message attendees · ${msgFor.title}`} onClose={() => setMsgFor(null)}
          actions={<><button className="btn btn-ghost" onClick={() => setMsgFor(null)}>Cancel</button><button className="btn btn-primary" disabled={!msg.trim()} onClick={sendAll}>Send to {attendees(msgFor).length}</button></>}>
          <label className="sr-only" htmlFor="gs-msg">Message</label>
          <textarea id="gs-msg" className="textarea" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} />
        </Modal>
      )}
    </>
  );
}
