import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Avatar, Modal } from './ui.jsx';
import { useStore } from '../lib/store.jsx';
import { convKey, conversationsFor } from '../lib/recruiting.js';

function timeLabel(iso) {
  const d = new Date(iso);
  const t = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return new Date().toDateString() === d.toDateString() ? t : `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${t}`;
}

/**
 * Slack-style direct messages between accounts (used by the recruiter portal).
 * `start` opens or starts a conversation with { key, name, role }; `contacts` feeds the "New message" picker.
 */
export default function DirectChat({ start = null, contacts = [], title = 'Messages' }) {
  const { state, dispatch } = useStore();
  const me = state.user.email.toLowerCase();
  const convs = conversationsFor(state.conversations, me);
  const [active, setActive] = useState(() => (start ? convKey(me, start.key) : convs[0]?.key || null));
  const [pending, setPending] = useState(start);
  const [text, setText] = useState('');
  const [picking, setPicking] = useState(false);
  const [mobileThread, setMobileThread] = useState(Boolean(start));
  const endRef = useRef(null);

  const conv = convs.find((c) => c.key === active);
  const other = conv?.other || (pending && convKey(me, pending.key) === active ? pending : null);
  const messages = conv?.messages || [];

  useEffect(() => {
    if (conv?.unread) dispatch({ type: 'MARK_CONV_READ', key: active });
  }, [active, conv?.unread, dispatch]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [active, messages.length]);

  const openWith = (p) => { setPending(p); setActive(convKey(me, p.key)); setPicking(false); setMobileThread(true); };
  const send = (e) => {
    e?.preventDefault();
    if (!text.trim() || !other) return;
    dispatch({ type: 'SEND_DIRECT', to: { key: other.key, name: other.name, role: other.role || '' }, text });
    setText('');
  };
  const list = [...convs];
  if (pending && !convs.some((c) => c.key === convKey(me, pending.key))) list.unshift({ key: convKey(me, pending.key), other: pending, unread: 0, last: null });

  return (
    <div className={`chat card${mobileThread ? ' show-thread' : ''}`}>
      <aside className="chat-side" aria-label="Conversations">
        <div className="chat-side-head">
          <strong>{title}</strong>
          <button className="icon-btn" aria-label="New message" title="New message" onClick={() => setPicking(true)}><Icon name="pen" size={16} /></button>
        </div>
        <div className="chat-section">Direct messages</div>
        {list.length === 0 && <p className="small" style={{ padding: '0 8px', opacity: 0.8 }}>No conversations yet.</p>}
        {list.map((c) => (
          <button key={c.key} className={`chat-link${active === c.key ? ' active' : ''}`} onClick={() => { setActive(c.key); setMobileThread(true); }}>
            <Avatar name={c.other.name} size={22} />
            <span className="grow" style={{ minWidth: 0 }}>{c.other.name}{c.last && <span className="chat-preview">{c.last.from === me ? 'You: ' : ''}{c.last.text}</span>}</span>
            {c.unread > 0 && <span className="count">{c.unread}</span>}
          </button>
        ))}
        <button className="chat-link muted" onClick={() => setPicking(true)}><Icon name="plus" size={14} /> <span className="grow">New message</span></button>
      </aside>
      <section className="chat-main">
        {other ? (
          <>
            <header className="chat-head">
              <button className="icon-btn chat-back" aria-label="Back to conversations" onClick={() => setMobileThread(false)}><Icon name="chevronLeft" size={18} /></button>
              <div className="chat-title"><Avatar name={other.name} size={28} /><span><strong>{other.name}</strong>{other.role ? <span className="small muted"> · {other.role}</span> : null}</span></div>
            </header>
            <ol className="chat-thread">
              {messages.length === 0 && <li className="chat-empty muted small">Start the conversation with {other.name}. Be specific about the role and next step.</li>}
              {messages.map((m, i) => {
                const mine = m.from === me;
                const name = mine ? state.user.name : other.name;
                const grouped = messages[i - 1]?.from === m.from && new Date(m.at) - new Date(messages[i - 1].at) < 5 * 60000;
                return (
                  <li key={m.id} className={`chat-msg${grouped ? ' grouped' : ''}`}>
                    {grouped ? <span className="chat-gutter" /> : <Avatar name={name} src={mine ? state.user.photo : null} size={36} />}
                    <div className="chat-body">
                      {!grouped && <div className="chat-meta"><strong>{name}</strong><span className="small muted">{timeLabel(m.at)}</span></div>}
                      <p>{m.text}</p>
                    </div>
                  </li>
                );
              })}
              <li ref={endRef} aria-hidden="true" />
            </ol>
            <form className="chat-compose" onSubmit={send}>
              <label className="sr-only" htmlFor="dm-input">Message</label>
              <textarea id="dm-input" className="textarea" rows={1} value={text} placeholder={`Message ${other.name}`} onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <button className="btn btn-primary" type="submit" disabled={!text.trim()} aria-label="Send"><Icon name="send" size={16} /></button>
            </form>
            <p className="chat-hint small muted">Enter to send · Shift + Enter for a new line · volve. members see this in Network → Messages.</p>
          </>
        ) : (
          <div className="chat-empty-state"><Icon name="message" size={28} /><p>Pick a conversation or start a new one.</p><button className="btn btn-primary" onClick={() => setPicking(true)}>New message</button></div>
        )}
      </section>
      {picking && (
        <Modal title="New message" onClose={() => setPicking(false)}>
          <ul className="people-pick">
            {contacts.map((p) => (
              <li key={p.key}>
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><Avatar name={p.name} src={p.photo} /><span><strong>{p.name}</strong><span className="small muted" style={{ display: 'block' }}>{p.role}</span></span></span>
                <button className="btn btn-sm btn-secondary" onClick={() => openWith(p)}>Message</button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}
