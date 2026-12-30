import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useToast } from '../../components/ui.jsx';
import { DAYS, upcomingSlots, etLabel, joinWindow, oneToOneRoom, groupRoom } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

/** Calendar: set weekly availability once (job seekers book open slots), and see upcoming 1:1 and group sessions. */
export default function MentorCalendar() {
  const { dispatch, mentorId, availability, impact, groupSessions, mentees } = useMentor();
  const toast = useToast();
  const [rows, setRows] = useState(availability);
  const [dirty, setDirty] = useState(false);
  const change = (i, k, v) => { setRows(rows.map((r, j) => (j === i ? { ...r, [k]: k === 'day' ? Number(v) : v } : r))); setDirty(true); };
  const save = () => {
    const valid = rows.filter((r) => r.start < r.end);
    dispatch({ type: 'SET_AVAILABILITY', mentorId, slots: valid });
    setRows(valid); setDirty(false);
    toast('Availability saved');
  };
  const booked = mentees.flatMap((m) => m.sessions.filter((s) => s.status === 'scheduled').map((s) => s.at));
  const open = upcomingSlots(dirty ? rows : availability, { booked });
  const now = new Date();
  const agenda = [
    ...impact.upcoming.map((s) => ({ key: s.id + s.requestId, at: s.at, minutes: s.minutes, title: `1:1 with ${s.mentee}`, kind: '1:1', room: oneToOneRoom(s.requestId, s.id) })),
    ...groupSessions.filter((s) => new Date(s.start) > new Date(now.getTime() - 3 * 36e5)).map((s) => ({ key: s.id, at: s.start, minutes: s.minutes, title: s.title, kind: 'Group', room: groupRoom(s.id) })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));
  const byDay = agenda.reduce((m, a) => { const d = etLabel(a.at).split(' · ')[0]; (m[d] = m[d] || []).push(a); return m; }, {});

  return (
    <>
      <div className="page-head"><div><h1>Calendar</h1><p>Set your weekly hours once. Job seekers and you book from the open slots, so nobody trades ten messages to find a time.</p></div></div>
      <div className="grid grid-main">
        <section className="card stack-sm" aria-labelledby="agenda-h">
          <h2 id="agenda-h">Upcoming sessions</h2>
          {agenda.length === 0 ? <p className="small muted">Nothing booked yet.</p> : Object.entries(byDay).map(([day, items]) => (
            <div key={day} className="agenda-day">
              <h3>{day}</h3>
              <ul className="agenda">
                {items.map((a) => {
                  const w = joinWindow(a.at, a.minutes);
                  return (
                    <li key={a.key}>
                      <span className="agenda-time">{etLabel(a.at, { timeOnly: true })}</span>
                      <span className="grow"><strong>{a.title}</strong><span className="small muted" style={{ display: 'block' }}>{a.kind} · {a.minutes} min · video</span></span>
                      <a className={`btn btn-sm ${w === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/mentor/room/${encodeURIComponent(a.room)}`}><Icon name="video" size={14} /> {w === 'open' ? 'Join' : 'Room'}</a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
        <aside className="stack">
          <section className="card stack-sm" aria-labelledby="avail-h">
            <h2 id="avail-h">Weekly availability (Eastern)</h2>
            {rows.map((r, i) => (
              <div key={i} className="avail-row">
                <label className="sr-only" htmlFor={`d-${i}`}>Day</label>
                <select id={`d-${i}`} className="select select-sm" value={r.day} onChange={(e) => change(i, 'day', e.target.value)}>{DAYS.map((d, k) => <option key={d} value={k}>{d}</option>)}</select>
                <label className="sr-only" htmlFor={`s-${i}`}>From</label>
                <input id={`s-${i}`} className="input" type="time" step="1800" value={r.start} onChange={(e) => change(i, 'start', e.target.value)} />
                <span className="small muted">to</span>
                <label className="sr-only" htmlFor={`e-${i}`}>To</label>
                <input id={`e-${i}`} className="input" type="time" step="1800" value={r.end} onChange={(e) => change(i, 'end', e.target.value)} />
                <button className="icon-btn" aria-label="Remove" onClick={() => { setRows(rows.filter((_, j) => j !== i)); setDirty(true); }}><Icon name="x" size={16} /></button>
              </div>
            ))}
            <div className="row">
              <button className="btn btn-sm btn-ghost" onClick={() => { setRows([...rows, { day: 1, start: '18:00', end: '19:00' }]); setDirty(true); }}><Icon name="plus" size={14} /> Add hours</button>
              <button className="btn btn-sm btn-primary" disabled={!dirty} onClick={save}>Save</button>
            </div>
            <p className="small muted" style={{ margin: 0 }}><strong className="num">{open.length}</strong> open 30-minute slots in the next two weeks.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
