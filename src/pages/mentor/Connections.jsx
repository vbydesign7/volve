import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, Modal, useToast } from '../../components/ui.jsx';
import { convKey } from '../../lib/recruiting.js';
import { etLabel, upcomingSlots, oneToOneRoom, joinWindow } from '../../lib/mentoring.js';
import { useMentor } from './common.jsx';

const timeLabel = (iso) => {
  const d = new Date(iso);
  const t = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return new Date().toDateString() === d.toDateString() ? t : `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${t}`;
};

/**
 * Connections: every mentee, each with a private message line to the mentor.
 * Built for "something changed": quick messages for running late or moving a session, and reschedule in one step.
 */
export default function Connections() {
  const { state, dispatch, mentees, availability } = useMentor();
  const toast = useToast();
  const me = state.user.email.toLowerCase();
  const active = mentees.filter((m) => !m.hired).concat(mentees.filter((m) => m.hired));
  const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const [sel, setSel] = useState(() => params.get('to') || active[0]?.request.seekerEmail || null);
  const [mobileThread, setMobileThread] = useState(Boolean(params.get('to')));
  const [text, setText] = useState('');
  const [resched, setResched] = useState(null);
  const [notify, setNotify] = useState(true);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  const m = active.find((x) => x.request.seekerEmail === sel) || active[0];
  const key = m ? convKey(me, m.request.seekerEmail) : null;
  const conv = key ? state.conversations[key] : null;
  const messages = conv?.messages || [];
  const next = m?.sessions.filter((s) => s.status === 'scheduled').sort((a, b) => new Date(a.at) - new Date(b.at))[0];
  const unreadFor = (x) => {
    const c = state.conversations[convKey(me, x.request.seekerEmail)];
    return c ? c.messages.slice(c.readBy?.[me] || 0).filter((msg) => msg.from !== me).length : 0;
  };

  useEffect(() => {
    if (conv && (conv.readBy?.[me] || 0) < conv.messages.length) dispatch({ type: 'MARK_CONV_READ', key });
  }, [key, messages.length]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [key, messages.length]);

  if (!active.length) {
    return (
      <>
        <div className="page-head"><div><h1>Connections</h1><p>Your mentees, each with a private line to you.</p></div></div>
        <div className="card"><EmptyState icon="users" title="No connections yet" action={<a className="btn btn-primary" href="#/mentor/requests">See requests</a>}>When you accept a mentorship request, that person appears here and you can message them directly.</EmptyState></div>
      </>
    );
  }

  const to = { key: m.request.seekerEmail, name: m.request.seekerName, role: `Mentee · ${m.request.details?.field || ''}` };
  const send = (body = text) => {
    if (!body.trim()) return;
    dispatch({ type: 'SEND_DIRECT', to, text: body });
    setText('');
  };
  const first = m.request.seekerName.split(' ')[0];
  const quick = [
    { label: 'Running late', text: `Hi ${first}, I'm running about 5 minutes late. See you shortly!` },
    { label: 'Need to reschedule', text: `Hi ${first}, something came up and I need to move our session${next ? ` on ${etLabel(next.at)}` : ''}. I'll send a new time shortly. Sorry for the change!` },
    next && { label: 'Reminder', text: `Reminder: our session is ${etLabel(next.at)}. Join from your Mentorship page a few minutes early to test your camera.` },
    { label: 'Next step', text: `Great talking today! Your next step before we meet again: ` },
  ].filter(Boolean);
  const booked = mentees.flatMap((x) => x.sessions.filter((s) => s.status === 'scheduled').map((s) => s.at));

  const doReschedule = (at) => {
    dispatch({ type: 'RESCHEDULE_SESSION', id: m.request.id, sessionId: resched.id, at });
    if (notify) send(`Hi ${first}, I've moved our session from ${etLabel(resched.at)} to ${etLabel(at)}. The video room link stays the same. Let me know if the new time doesn't work.`);
    toast(`Moved to ${etLabel(at)}${notify ? ` and messaged ${first}` : ''}`);
    setResched(null);
  };
  const doCancel = () => {
    dispatch({ type: 'SESSION_STATUS', id: m.request.id, sessionId: resched.id, status: 'cancelled' });
    if (notify) send(`Hi ${first}, I need to cancel our session on ${etLabel(resched.at)}. I'll book a new time with you soon.`);
    toast('Session cancelled');
    setResched(null);
  };

  return (
    <>
      <div className="page-head"><div><h1>Connections</h1><p>A private line with each mentee, for quick check-ins and schedule changes. Only the two of you can see it.</p></div></div>
      <div className={`chat card${mobileThread ? ' show-thread' : ''}`}>
        <aside className="chat-side" aria-label="Mentees">
          <div className="chat-side-head"><strong>Your mentees</strong></div>
          {active.map((x) => {
            const n = unreadFor(x);
            const ns = x.sessions.filter((s) => s.status === 'scheduled').sort((a, b) => new Date(a.at) - new Date(b.at))[0];
            const isSel = x.request.seekerEmail === m.request.seekerEmail;
            return (
              <button key={x.request.id} className={`chat-link conn-link${isSel ? ' active' : ''}`} aria-current={isSel ? 'true' : undefined} onClick={() => { setSel(x.request.seekerEmail); setMobileThread(true); }}>
                <Avatar name={x.request.seekerName} src={x.account?.photo} size={30} />
                <span className="grow" style={{ minWidth: 0 }}>
                  {x.request.seekerName}{x.hired && <span className="chat-tag">Hired</span>}
                  <span className="chat-preview">{ns ? `Next: ${etLabel(ns.at)}` : 'No session booked'}</span>
                </span>
                {n > 0 && !isSel && <span className="count">{n}</span>}
              </button>
            );
          })}
        </aside>
        <section className="chat-main">
          <header className="chat-head conn-head">
            <button className="icon-btn chat-back" aria-label="Back to mentees" onClick={() => setMobileThread(false)}><Icon name="chevronLeft" size={18} /></button>
            <div className="chat-title"><Avatar name={m.request.seekerName} src={m.account?.photo} size={30} /><span><strong>{m.request.seekerName}</strong><span className="small muted"> · {m.request.details?.field}</span></span></div>
            <span className="grow" />
            {next ? (
              <div className="row" style={{ gap: 6 }}>
                <span className="chip"><Icon name="calendar" size={12} /> {etLabel(next.at)}</span>
                <button className="btn btn-sm btn-secondary" onClick={() => setResched(next)}>Reschedule</button>
                <a className={`btn btn-sm ${joinWindow(next.at, next.minutes) === 'open' ? 'btn-primary' : 'btn-ghost'}`} href={`#/mentor/room/${encodeURIComponent(oneToOneRoom(m.request.id, next.id))}`}><Icon name="video" size={14} /> Room</a>
              </div>
            ) : <a className="btn btn-sm btn-secondary" href="#/mentor/mentees">Book a session</a>}
          </header>
          <div className="private-line"><Icon name="shield" size={12} /> Private line between you and {first}. {m.account ? `${first} sees this in Network → Messages.` : 'Sample mentee: messages are saved but there is no one to reply.'}</div>
          <ol className="chat-thread">
            {messages.length === 0 && <li className="chat-empty muted small">No messages yet. Say hello, or use a quick message below.</li>}
            {messages.map((msg, i) => {
              const mine = msg.from === me;
              const name = mine ? state.user.name : m.request.seekerName;
              const grouped = messages[i - 1]?.from === msg.from && new Date(msg.at) - new Date(messages[i - 1].at) < 5 * 60000;
              return (
                <li key={msg.id} className={`chat-msg${grouped ? ' grouped' : ''}`}>
                  {grouped ? <span className="chat-gutter" /> : <Avatar name={name} src={mine ? state.user.photo : m.account?.photo} size={36} />}
                  <div className="chat-body">{!grouped && <div className="chat-meta"><strong>{name}</strong><span className="small muted">{timeLabel(msg.at)}</span></div>}<p>{msg.text}</p></div>
                </li>
              );
            })}
            <li ref={endRef} aria-hidden="true" />
          </ol>
          <div className="quick-replies" role="group" aria-label="Quick messages">
            {quick.map((q) => <button key={q.label} className="btn btn-sm btn-secondary" onClick={() => { setText(q.text); inputRef.current?.focus(); }}>{q.label}</button>)}
          </div>
          <form className="chat-compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label className="sr-only" htmlFor="conn-input">Message {m.request.seekerName}</label>
            <textarea ref={inputRef} id="conn-input" className="textarea" rows={1} value={text} placeholder={`Message ${first} privately`} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button className="btn btn-primary" type="submit" disabled={!text.trim()} aria-label="Send"><Icon name="send" size={16} /></button>
          </form>
          <p className="chat-hint small muted">Enter to send · Shift + Enter for a new line</p>
        </section>
      </div>

      {resched && (() => {
        const slots = upcomingSlots(availability, { booked: booked.filter((b) => b !== resched.at) }).slice(0, 12);
        return (
          <Modal title={`Reschedule with ${m.request.seekerName}`} onClose={() => setResched(null)} large
            actions={<><button className="btn btn-ghost" onClick={doCancel}>Cancel session instead</button><button className="btn btn-secondary" onClick={() => setResched(null)}>Keep current time</button></>}>
            <p className="small muted" style={{ marginTop: 0 }}>Currently {etLabel(resched.at)}. Pick a new time from your availability; the video room stays the same.</p>
            {slots.length === 0 ? <p>No open slots. <a href="#/mentor/calendar">Add availability</a>.</p> : <div className="slot-grid">{slots.map((s) => <button key={s} className="slot" onClick={() => doReschedule(s)}>{etLabel(s)}</button>)}</div>}
            <label className="checkbox small" style={{ marginTop: 12 }}><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Message {first} about the change</label>
          </Modal>
        );
      })()}
    </>
  );
}
