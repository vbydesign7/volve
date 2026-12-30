import Icon from '../../components/Icon.jsx';
import { Stat, Avatar } from '../../components/ui.jsx';
import { encouragementFor } from '../../lib/encouragement.js';
import { etLabel, joinWindow, oneToOneRoom, groupRoom } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

const TIPS = [
  'One honest piece of feedback beats ten encouraging ones.',
  'Ask what they tried since last time before giving new advice.',
  'End every session with one clear next step.',
  'Share how you made the switch, including what went wrong.',
  'A quick message between sessions keeps momentum going.',
];

/** Mentor home: welcome, three numbers, to-dos and the next sessions with Join buttons. */
export default function MentorHome() {
  const { state, me, impact, mentees, groupSessions, unread } = useMentor();
  const now = new Date();
  const upcomingGroup = groupSessions.filter((s) => new Date(s.start) > now).slice(0, 3).map((s) => ({ kind: 'group', at: s.start, minutes: s.minutes, title: s.title, room: groupRoom(s.id) }));
  const upcoming1 = impact.upcoming.slice(0, 5).map((s) => ({ kind: '1:1', at: s.at, minutes: s.minutes, title: `1:1 with ${s.mentee}`, room: oneToOneRoom(s.requestId, s.id) }));
  const agenda = [...upcoming1, ...upcomingGroup].sort((a, b) => new Date(a.at) - new Date(b.at)).slice(0, 5);
  const lastDone = mentees.flatMap((m) => m.sessions.filter((s) => s.status === 'done').map((s) => ({ ...s, m }))).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  const needsNote = lastDone && !lastDone.m.notes.some((n) => new Date(n.at) >= new Date(lastDone.at));

  const todos = [
    impact.overdue && { icon: 'clock', text: `${impact.overdue} request${impact.overdue === 1 ? ' is' : 's are'} past the 48-hour reply target`, href: '#/mentor/requests', cta: 'Reply' },
    impact.pending - impact.overdue > 0 && { icon: 'inbox', text: `${impact.pending - impact.overdue} new request${impact.pending - impact.overdue === 1 ? '' : 's'} to review`, href: '#/mentor/requests', cta: 'Review' },
    needsNote && { icon: 'pen', text: `Add notes from your last session with ${lastDone.m.request.seekerName}`, href: '#/mentor/mentees', cta: 'Add notes' },
    unread && { icon: 'message', text: `${unread} unread message${unread === 1 ? '' : 's'}`, href: '#/mentor/connections', cta: 'Open' },
  ].filter(Boolean);

  return (
    <>
      <div className="page-head welcome">
        <div>
          <h1>Welcome, {state.user.name}</h1>
          <p className="encourage"><Icon name="sparkle" size={14} /> {encouragementFor(state.user.loginCount, TIPS)}</p>
          <p className="small muted" style={{ margin: 0 }}>{me.currentRole ? `${me.currentRole} · ` : ''}Mentoring in {(me.fields || []).slice(0, 2).join(' and ') || 'your field'}</p>
        </div>
        <a className="btn btn-primary" href="#/mentor/requests"><Icon name="inbox" size={16} /> Requests{impact.pending ? ` (${impact.pending})` : ''}</a>
      </div>
      {me.pending && <div className="banner warn"><span className="banner-icon"><Icon name="clock" size={16} /></span><span>Your profile is being reviewed by the volve. team. Requests start once it's approved.</span></div>}
      <div className="grid grid-3">
        <Stat label="New requests" value={impact.pending} foot={impact.overdue ? `${impact.overdue} past 48 hours` : 'Reply within 48 hours'} />
        <Stat label="Sessions this week" value={impact.thisWeek} foot={`${impact.mentees} active mentee${impact.mentees === 1 ? '' : 's'}`} />
        <Stat label="Mentees hired" value={impact.hired} foot="Your success metric" />
      </div>
      <div className="grid grid-main">
        <div className="card stack-sm">
          <h2>To do</h2>
          {todos.length === 0 ? <p className="muted">You're all caught up.</p> : (
            <ul className="todo-list">{todos.map((t, i) => <li key={i}><span className="profile-list-icon"><Icon name={t.icon} size={16} /></span><span className="grow">{t.text}</span><a className="btn btn-sm btn-secondary" href={t.href}>{t.cta}</a></li>)}</ul>
          )}
        </div>
        <div className="card stack-sm">
          <h2>Coming up</h2>
          {agenda.length === 0 ? <p className="small muted">No sessions booked. Accept a request to schedule one.</p> : (
            <ul className="agenda">
              {agenda.map((a) => {
                const w = joinWindow(a.at, a.minutes);
                return (
                  <li key={a.room}>
                    <span className="agenda-icon"><Icon name={a.kind === 'group' ? 'users' : 'video'} size={16} /></span>
                    <span className="grow"><strong>{a.title}</strong><span className="small muted" style={{ display: 'block' }}>{etLabel(a.at)} · {a.minutes} min</span></span>
                    <a className={`btn btn-sm ${w === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/mentor/room/${encodeURIComponent(a.room)}`}><Icon name="video" size={14} /> {w === 'open' ? 'Join' : 'Room'}</a>
                  </li>
                );
              })}
            </ul>
          )}
          <a className="small" href="#/mentor/calendar">See calendar</a>
        </div>
      </div>
    </>
  );
}
