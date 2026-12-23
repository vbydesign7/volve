import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { Modal, useToast } from './ui.jsx';
import { useStore, recruiterFor } from '../lib/store.jsx';
import { draftFollowUp } from '../lib/ai.js';

/** AI follow-up draft (PRD F6): drafted by Claude or a template; never sent automatically. */
export default function DraftModal({ app, onClose }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const recruiter = recruiterFor(state, app);
  const [tone, setTone] = useState('warm');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({ subject: '', body: '', source: '' });

  const generate = async (t = tone) => {
    setLoading(true);
    const d = await draftFollowUp({ app, recruiter, userName: state.user?.name, tone: t });
    setDraft(d);
    setLoading(false);
  };
  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mailto = `mailto:${recruiter?.email || ''}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
      toast('Draft copied');
    } catch {
      toast('Copy failed', 'error');
    }
  };
  const markSent = () => {
    dispatch({ type: 'MARK_FOLLOWED_UP', id: app.id });
    toast(`Follow-up logged. Next reminder in 10 days.`);
    onClose();
  };

  return (
    <Modal
      large
      title={`Follow up with ${app.company}`}
      onClose={onClose}
      actions={
        <>
          <button className="btn btn-ghost" onClick={copy} disabled={loading}>
            <Icon name="copy" size={16} /> Copy
          </button>
          <a className="btn btn-secondary" href={mailto} aria-disabled={loading}>
            <Icon name="mail" size={16} /> Open in my email
          </a>
          <button className="btn btn-primary" onClick={markSent} disabled={loading}>
            <Icon name="check" size={16} /> Mark as sent
          </button>
        </>
      }
    >
      <div className="row-between">
        <span className="ai-label">
          <Icon name="sparkle" size={14} /> {draft.source === 'ai' ? 'Drafted by AI (Claude)' : draft.source ? 'Template draft (AI not configured)' : 'Drafting…'}
        </span>
        <div className="segmented" role="group" aria-label="Tone">
          {['warm', 'concise'].map((t) => (
            <button
              key={t}
              aria-pressed={tone === t}
              onClick={() => {
                setTone(t);
                generate(t);
              }}
            >
              {t === 'warm' ? 'Warm' : 'Concise'}
            </button>
          ))}
        </div>
      </div>
      <p className="small muted">
        To: {recruiter ? `${recruiter.name} <${recruiter.email}>` : 'No recruiter contact yet. Find them with the LinkedIn search link on the application.'}
      </p>
      <div className="field">
        <label htmlFor="draft-subject">Subject</label>
        <input id="draft-subject" className="input" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} disabled={loading} />
      </div>
      <div className="field">
        <label htmlFor="draft-body">Message</label>
        <textarea id="draft-body" className="textarea" style={{ minHeight: 220 }} value={loading ? 'Writing your draft…' : draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} disabled={loading} />
        <span className="hint">Review and edit before sending. volve. never sends anything for you.</span>
      </div>
    </Modal>
  );
}
