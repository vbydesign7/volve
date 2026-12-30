import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, Modal } from '../components/ui.jsx';
import Profile from '../components/Profile.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { threadFor, unreadCount, dmList, dmId } from '../lib/messages.js';
import { conversationsFor } from '../lib/recruiting.js';
import people from '../data/network.json';
import seed from '../data/channels.json';

const person = (id) => people.find((p) => p.id === id);
const VIEWS = [
  { id: 'messages', label: 'Messages', to: '/app/network' },
  { id: 'profile', label: 'My profile', to: '/app/network/profile' },
];

function timeLabel(iso) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Network: your LinkedIn-style profile, and Slack-style messages (channels + direct messages) instead of followers. */
export default function Network({ view = 'messages' }) {
  const { state, dispatch } = useStore();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Network</h1>
          <p>{view === 'profile' ? 'Your profile is what people see when you message them.' : 'Talk with peers, recruiters and hiring managers. No followers to chase, just conversations.'}</p>
        </div>
      </div>
      <div className="segmented tracker-tabs" role="tablist" aria-label="Network views">
        {VIEWS.map((v) => <button key={v.id} role="tab" aria-selected={view === v.id} aria-pressed={view === v.id} onClick={() => navigate(v.to)}>{v.label}</button>)}
      </div>
      {view === 'profile' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden', maxWidth: 860 }}>
          <Profile person={state.user} editable onSave={(fields) => dispatch({ type: 'UPDATE_USER', fields })} />
        </div>
      ) : (
        <Messages />
      )}
    </>
  );
}

function Messages() {
  const { state, dispatch } = useStore();
  const [active, setActive] = useState(() => { const c = new URLSearchParams(window.location.hash.split('?')[1] || '').get('conv'); return c ? `conv:${c}` : 'general'; });
  const [mobileThread, setMobileThread] = useState(() => window.location.hash.includes('conv='));
  const [text, setText] = useState('');
  const [viewing, setViewing] = useState(null);
  const [picking, setPicking] = useState(false);
  const endRef = useRef(null);
  const me = state.user;

  const dms = dmList(seed.messages, state.messages, state.dms).map(person).filter(Boolean);
  // Direct messages from other volve. accounts, such as recruiters.
  const meKey = me.email.toLowerCase();
  const accountConvs = conversationsFor(state.conversations, meKey);
  const isConv = active.startsWith('conv:');
  // A conversation opened from a link (e.g. "Message Renee") may not have any messages yet.
  const qp = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const pendingConv = qp.get('conv') && qp.get('to') ? { key: qp.get('conv'), other: { key: qp.get('to'), name: qp.get('name') || 'Mentor', role: 'Mentor' }, messages: [], unread: 0 } : null;
  const conv = isConv ? accountConvs.find((c) => c.key === active.slice(5)) || (pendingConv?.key === active.slice(5) ? pendingConv : null) : null;
  const thread = useMemo(
    () => (isConv ? (conv?.messages || []).map((m) => ({ ...m, from: m.from === meKey ? 'me' : `acct:${m.from}` })) : threadFor(active, seed.messages, state.messages)),
    [active, state.messages, conv, isConv, meKey],
  );
  const isDm = active.startsWith('dm:') || isConv;
  const other = isConv ? { name: conv?.other.name || 'Member', headline: conv?.other.role || '' } : isDm ? person(active.slice(3)) : null;
  const channel = !isDm ? seed.channels.find((c) => c.id === active) : null;

  useEffect(() => {
    if (isConv) { if (conv?.unread) dispatch({ type: 'MARK_CONV_READ', key: conv.key }); }
    else dispatch({ type: 'MARK_READ', channel: active });
  }, [active, thread.length, dispatch, isConv, conv?.unread, conv?.key]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [active, thread.length]);

  const open = (id) => { setActive(id); setMobileThread(true); };
  const openDm = (p) => { dispatch({ type: 'OPEN_DM', personId: p.id }); setViewing(null); setPicking(false); open(dmId(p.id)); };
  const send = (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    if (isConv) dispatch({ type: 'SEND_DIRECT', to: conv.other, text });
    else dispatch({ type: 'SEND_MESSAGE', channel: active, text });
    setText('');
  };
  const badge = (id) => {
    const n = id === active ? 0 : unreadCount(id, seed.messages, state.messages, state.readAt);
    return n > 0 ? <span className="count" aria-label={`${n} unread`}>{n}</span> : null;
  };
  const author = (m) => (m.from === 'me' ? { name: me.name, photo: me.photo, isMe: true } : m.from.startsWith('acct:') ? { name: other.name, isAccount: true } : person(m.from) || { name: 'Member' });

  return (
    <div className={`chat card${mobileThread ? ' show-thread' : ''}`}>
      <aside className="chat-side" aria-label="Conversations">
        <div className="chat-side-head">
          <strong>volve. community</strong>
          <button className="icon-btn" aria-label="New message" title="New message" onClick={() => setPicking(true)}><Icon name="pen" size={16} /></button>
        </div>
        <div className="chat-section">Channels</div>
        {seed.channels.map((c) => (
          <button key={c.id} className={`chat-link${active === c.id ? ' active' : ''}`} aria-current={active === c.id ? 'true' : undefined} onClick={() => open(c.id)}>
            <span className="hash">#</span><span className="grow">{c.name}</span>{badge(c.id)}
          </button>
        ))}
        <div className="chat-section">Direct messages</div>
        {dms.map((p) => (
          <button key={p.id} className={`chat-link${active === dmId(p.id) ? ' active' : ''}`} onClick={() => open(dmId(p.id))}>
            <Avatar name={p.name} size={22} /><span className="grow">{p.name}</span>{badge(dmId(p.id))}
          </button>
        ))}
        {[...(pendingConv && !accountConvs.some((c) => c.key === pendingConv.key) ? [pendingConv] : []), ...accountConvs].map((c) => (
          <button key={c.key} className={`chat-link${active === `conv:${c.key}` ? ' active' : ''}`} onClick={() => open(`conv:${c.key}`)}>
            <Avatar name={c.other.name} size={22} /><span className="grow">{c.other.name} <span className="chat-tag">{/recruiter/i.test(c.other.role) ? 'Recruiter' : /mentor/i.test(c.other.role) ? 'Mentor' : 'Member'}</span></span>
            {c.unread > 0 && active !== `conv:${c.key}` && <span className="count">{c.unread}</span>}
          </button>
        ))}
        <button className="chat-link muted" onClick={() => setPicking(true)}><Icon name="plus" size={14} /> <span className="grow">New message</span></button>
      </aside>

      <section className="chat-main" aria-label={isDm ? `Conversation with ${other?.name}` : `#${channel?.name}`}>
        <header className="chat-head">
          <button className="icon-btn chat-back" aria-label="Back to conversations" onClick={() => setMobileThread(false)}><Icon name="chevronLeft" size={18} /></button>
          {isConv && <span className="sr-only">Private conversation</span>}
          {isDm ? (
            <button className="chat-title" onClick={() => !isConv && setViewing(other)}><Avatar name={other.name} size={28} /> <span><strong>{other.name}</strong><span className="small muted"> · {other.headline}</span></span></button>
          ) : (
            <div className="chat-title"><span><strong># {channel.name}</strong><span className="small muted"> · {channel.topic}</span></span></div>
          )}
        </header>
        {isConv && <div className="private-line"><Icon name="shield" size={12} /> Private conversation with {other.name}. Only the two of you can see it.</div>}
        <ol className="chat-thread">
          {thread.length === 0 && <li className="chat-empty muted small">This is the start of your conversation{other ? ` with ${other.name}` : ''}. Say hello and mention why you're reaching out.</li>}
          {thread.map((m, i) => {
            const a = author(m);
            const prev = thread[i - 1];
            const grouped = prev && prev.from === m.from && new Date(m.at) - new Date(prev.at) < 5 * 60000;
            return (
              <li key={m.id} className={`chat-msg${grouped ? ' grouped' : ''}`}>
                {grouped ? <span className="chat-gutter" /> : (
                  <button className="chat-avatar" onClick={() => !a.isMe && !a.isAccount && setViewing(person(m.from))} aria-label={a.isMe ? 'You' : `View ${a.name}'s profile`} disabled={a.isMe || a.isAccount}>
                    <Avatar name={a.name} src={a.photo} size={36} />
                  </button>
                )}
                <div className="chat-body">
                  {!grouped && (
                    <div className="chat-meta">
                      {a.isMe || a.isAccount ? <strong>{a.name}</strong> : <button className="link-btn" onClick={() => setViewing(person(m.from))}><strong>{a.name}</strong></button>}
                      <span className="small muted">{timeLabel(m.at)}</span>
                    </div>
                  )}
                  <p>{m.text}</p>
                </div>
              </li>
            );
          })}
          <li ref={endRef} aria-hidden="true" />
        </ol>
        {isConv && /mentor/i.test(conv?.other.role || '') && (
          <div className="quick-replies" role="group" aria-label="Quick messages">
            {[
              ['Running late', `Hi ${other.name.split(' ')[0]}, I'm running about 5 minutes late. Sorry!`],
              ['Need to reschedule', `Hi ${other.name.split(' ')[0]}, something came up. Could we move our next session? Any of your other open times would work for me.`],
              ['Thank you', `Thank you for today's session, ${other.name.split(' ')[0]}! I'll work on the next step and update you.`],
            ].map(([label, t]) => <button key={label} type="button" className="btn btn-sm btn-secondary" onClick={() => setText(t)}>{label}</button>)}
          </div>
        )}
        <form className="chat-compose" onSubmit={send}>
          <label className="sr-only" htmlFor="chat-input">Message</label>
          <textarea
            id="chat-input" className="textarea" rows={1} value={text} placeholder={`Message ${isDm ? other.name : `#${channel.name}`}`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <button className="btn btn-primary" type="submit" disabled={!text.trim()} aria-label="Send"><Icon name="send" size={16} /></button>
        </form>
        <p className="chat-hint small muted">Enter to send · Shift + Enter for a new line · Community members are sample profiles.</p>
      </section>

      {viewing && (
        <Modal title="Profile" onClose={() => setViewing(null)} large>
          <div style={{ margin: -20 }}>
            <Profile person={viewing} onMessage={() => openDm(viewing)} />
          </div>
        </Modal>
      )}
      {picking && (
        <Modal title="New message" onClose={() => setPicking(false)}>
          <p className="small muted">Pick someone to message. Tap a name to see their profile first.</p>
          <ul className="people-pick">
            {people.map((p) => (
              <li key={p.id}>
                <button className="link-btn row" style={{ gap: 10, flexWrap: 'nowrap', textAlign: 'left' }} onClick={() => { setPicking(false); setViewing(p); }}>
                  <Avatar name={p.name} /> <span><strong>{p.name}</strong><span className="small muted" style={{ display: 'block' }}>{p.type} · {p.headline}</span></span>
                </button>
                <button className="btn btn-sm btn-secondary" onClick={() => openDm(p)}>Message</button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}
