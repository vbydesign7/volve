import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import seedSessions from '../data/sessions.json';
import { allMentors } from '../lib/mentors.js';
import { allGroupSessions, joinWindow, groupRoom } from '../lib/mentoring.js';

const TOPICS = ['All topics', ...Array.from(new Set(seedSessions.map((s) => s.topic)))];

/** "Wed, Dec 31 · 8:00 PM ET", always shown in Eastern time because that's when sessions run. */
function whenLabel(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  return `${day} · ${time} ET`;
}
const isPast = (s, now = Date.now()) => new Date(s.start).getTime() + s.minutes * 60000 < now;

/** Mentorship group sessions: live sessions with a filter by time (upcoming, past, my seats), topic and search. */
export default function Sessions() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [when, setWhen] = useState('upcoming');
  const [topic, setTopic] = useState('All topics');
  const [q, setQ] = useState('');
  const mine = state.sessions || [];
  const sessions = useMemo(() => allGroupSessions(seedSessions, state.mentorSessions, allMentors(state)), [state.mentorSessions, state.mentorProfiles]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return [...sessions]
      .sort((a, b) => new Date(a.start) - new Date(b.start))
      .filter((s) => (when === 'upcoming' ? !isPast(s) : when === 'past' ? isPast(s) : mine.includes(s.id)))
      .filter((s) => topic === 'All topics' || s.topic === topic)
      .filter((s) => !n || `${s.title} ${s.host.name} ${s.topic} ${s.description}`.toLowerCase().includes(n));
  }, [when, topic, q, mine, sessions]);
  const counts = { upcoming: sessions.filter((s) => !isPast(s)).length, past: sessions.filter((s) => isPast(s)).length, mine: mine.length };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mentorship group sessions</h1>
          <p>Live video sessions with mentors and guest hosts. Reserve a seat, then join from here.</p>
        </div>
      </div>
      <div className="card card-tight toolbar" role="search">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="ses-q">Search sessions</label>
          <input id="ses-q" className="input" placeholder="Topic or host" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="segmented" role="group" aria-label="When">
          <button aria-pressed={when === 'upcoming'} onClick={() => setWhen('upcoming')}>Upcoming ({counts.upcoming})</button>
          <button aria-pressed={when === 'past'} onClick={() => setWhen('past')}>Past ({counts.past})</button>
          <button aria-pressed={when === 'mine'} onClick={() => setWhen('mine')}>My seats ({counts.mine})</button>
        </div>
        <label className="sr-only" htmlFor="ses-topic">Filter by topic</label>
        <select id="ses-topic" className="select" style={{ width: 170 }} value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="card">
          <EmptyState icon="calendar" title={when === 'mine' ? 'No seats reserved yet' : 'No sessions match'}>
            {when === 'mine' ? 'Reserve a seat in an upcoming session and it shows up here.' : 'Try another topic or clear the search.'}
          </EmptyState>
        </div>
      ) : (
        <div className="stack">
          {list.map((s) => {
            const reserved = mine.includes(s.id);
            const past = isPast(s);
            const left = s.capacity - s.taken - (reserved ? 1 : 0);
            const tba = /to be announced/i.test(s.host.name);
            return (
              <article key={s.id} className="card session-row">
                <div className="session-date" aria-hidden="true">
                  <span>{new Date(s.start).toLocaleDateString('en-US', { month: 'short', timeZone: 'America/New_York' })}</span>
                  <strong>{new Date(s.start).toLocaleDateString('en-US', { day: 'numeric', timeZone: 'America/New_York' })}</strong>
                </div>
                <div className="stack-sm grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="chip"><Icon name="clock" size={12} /> {whenLabel(s.start)} · {s.minutes} min</span>
                    <span className="chip chip-outline">{s.topic}</span>
                    <span className="chip chip-outline">{s.level}</span>
                  </div>
                  <h3 style={{ margin: 0 }}>{s.title}</h3>
                  <p className="small muted" style={{ margin: 0 }}>{s.description}</p>
                  <div className="row small" style={{ gap: 8 }}>
                    {!tba && <Avatar name={s.host.name} />}
                    <span>{tba ? <span className="muted">Host to be announced</span> : <>Hosted by <strong>{s.host.name}</strong>{s.host.role ? <span className="muted"> · {s.host.role}</span> : null}</>}</span>
                  </div>
                </div>
                <div className="session-action">
                  {past ? (
                    <span className="chip chip-outline">Ended{reserved ? ' · you attended' : ''}</span>
                  ) : reserved ? (
                    <>
                      <span className="chip"><Icon name="check" size={12} /> Seat reserved</span>
                      <a className={`btn btn-sm ${joinWindow(s.start, s.minutes) === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/app/room/${encodeURIComponent(groupRoom(s.id))}`}><Icon name="video" size={14} /> {joinWindow(s.start, s.minutes) === 'open' ? 'Join video' : 'Video room'}</a>
                      <button className="btn btn-sm btn-ghost" onClick={() => { dispatch({ type: 'CANCEL_SESSION', id: s.id }); toast('Seat released'); }}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button className="btn btn-sm btn-primary" onClick={() => { dispatch({ type: 'RSVP_SESSION', id: s.id }); toast(left > 0 ? `Seat reserved: ${s.title}` : 'Added to the waitlist'); }}>
                        {left > 0 ? 'Reserve a seat' : 'Join waitlist'}
                      </button>
                      <span className={`small ${left <= 3 ? 'warn-text' : 'muted'}`}>{left > 0 ? `${left} of ${s.capacity} seats left` : 'Full'}</span>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
