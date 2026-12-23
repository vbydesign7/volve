import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { useStore } from '../lib/store.jsx';
import { companionReply, SUPPORT_RESOURCES } from '../lib/ai.js';

const PROMPTS = ['What should I do next?', 'Which follow-ups are due?', 'How is my search going?', 'Help me prep for my interview', 'How do I negotiate my offer?'];

export default function Companion() {
  const { state, dispatch } = useStore();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const logRef = useRef(null);
  const chat = state.chat;

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [chat.length, busy]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    setInput('');
    const userMsg = { role: 'user', content, at: new Date().toISOString() };
    dispatch({ type: 'CHAT_ADD', messages: [userMsg] });
    setBusy(true);
    const history = [...chat, userMsg].map(({ role, content: c }) => ({ role, content: c }));
    const r = await companionReply(history, state);
    dispatch({ type: 'CHAT_ADD', messages: [{ role: 'assistant', content: r.reply, distress: r.distress, source: r.source, at: new Date().toISOString() }] });
    setBusy(false);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>AI Companion</h1>
          <p>Practical help that knows your search: your applications, follow-ups and response rate.</p>
        </div>
        {chat.length > 0 && <button className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: 'CHAT_CLEAR' })}>Clear chat</button>}
      </div>
      <div className="card chat" style={{ padding: 0 }}>
        <div className="chat-log" ref={logRef} aria-live="polite">
          {chat.length === 0 && (
            <div className="stack" style={{ margin: 'auto', textAlign: 'center', alignItems: 'center', maxWidth: 460 }}>
              <span className="feature-icon"><Icon name="sparkle" /></span>
              <h2>Hi {state.user.name.split(' ')[0]}, what can I help with?</h2>
              <p className="muted small">I use your volve. data to suggest next steps. I'm not a therapist; if things feel heavy, I'll point you to people who can help.</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                {PROMPTS.map((p) => <button key={p} className="btn btn-sm btn-secondary" onClick={() => send(p)}>{p}</button>)}
              </div>
            </div>
          )}
          {chat.map((m, i) => (
            <div key={i} className="stack-sm" style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div className={`bubble ${m.role}`}>{m.content}</div>
              {m.role === 'assistant' && m.distress && (
                <div className="resources" role="note">
                  <strong>You don't have to handle this alone.</strong>
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                    {SUPPORT_RESOURCES.map((r) => <li key={r.label}><a href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{r.label}</a></li>)}
                  </ul>
                </div>
              )}
              {m.role === 'assistant' && <span className="small muted">{m.source === 'ai' ? 'Claude' : 'Built-in assistant (AI not configured)'}</span>}
            </div>
          ))}
          {busy && <div className="bubble assistant"><span className="spinner" aria-hidden="true" /> <span className="sr-only">Thinking</span></div>}
        </div>
        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <label className="sr-only" htmlFor="chat-input">Message</label>
          <input id="chat-input" className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about follow-ups, interviews, your offer…" autoComplete="off" />
          <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" size={16} /></button>
        </form>
      </div>
    </>
  );
}
