import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { CopyBox, Switch, Modal, useToast } from '../components/ui.jsx';
import { useStore, exportData, makeForwardingAddress } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';

export default function Settings() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const u = state.user;
  const [profile, setProfile] = useState({ name: u.name, targetRole: u.targetRole, industry: u.industry, location: u.location });
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const setConsent = (k) => (v) => dispatch({ type: 'UPDATE_USER', fields: { consents: { ...u.consents, [k]: v } } });
  const download = () => {
    const blob = new Blob([exportData(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `volve-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Your data was downloaded');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings &amp; Privacy</h1>
          <p>Your profile, your forwarding address and full control over your data.</p>
        </div>
      </div>
      <div className="grid grid-2">
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'UPDATE_USER', fields: profile }); toast('Profile saved'); }}>
          <h2>Profile</h2>
          {[['name', 'Full name'], ['targetRole', 'Target role'], ['industry', 'Industry'], ['location', 'Location']].map(([k, l]) => (
            <div className="field" key={k}>
              <label htmlFor={`p-${k}`}>{l}</label>
              <input id={`p-${k}`} className="input" value={profile[k] || ''} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />
            </div>
          ))}
          <div><button className="btn btn-primary" type="submit">Save profile</button></div>
        </form>

        <div className="stack">
          <div className="card stack">
            <h2>Forwarding address</h2>
            <CopyBox value={u.forwardingAddress} />
            <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => { dispatch({ type: 'UPDATE_USER', fields: { forwardingAddress: makeForwardingAddress(u.name) } }); toast('New address created. The old one keeps working for 7 days.'); }}>
              <Icon name="refresh" size={14} /> Create a new address
            </button>
          </div>
          <div className="card stack">
            <h2>Consent</h2>
            <Switch checked={u.consents.mentorShare} onChange={setConsent('mentorShare')} label="Share my progress with mentors I book" hint="Mentors see statuses and counts, never your notes or emails." />
            <Switch checked={u.consents.recruiterLookup} onChange={setConsent('recruiterLookup')} label="Look up recruiter contacts" hint="Business contact details only, from licensed sources." />
            <Switch checked={u.consents.directory} onChange={setConsent('directory')} label="Show me in the member directory" hint="Phase 2: lets other members find you for networking." />
          </div>
        </div>
      </div>

      <div className="card stack">
        <h2>Your data</h2>
        <p className="muted">Everything in this demo lives in your browser. Download it any time, or delete it for good.</p>
        <div className="row">
          <button className="btn btn-secondary" onClick={download}><Icon name="download" size={16} /> Download my data (JSON)</button>
          <button className="btn btn-ghost" onClick={() => { dispatch({ type: 'LOAD_SAMPLE' }); toast('Sample data loaded'); }}>Load sample data</button>
          <button className="btn btn-danger" onClick={() => setDeleting(true)}><Icon name="trash" size={16} /> Delete my account</button>
        </div>
      </div>

      {deleting && (
        <Modal
          title="Delete your account and all data?"
          onClose={() => setDeleting(false)}
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => setDeleting(false)}>Cancel</button>
              <button className="btn btn-danger" disabled={confirmText !== 'DELETE'} onClick={() => { dispatch({ type: 'DELETE_ACCOUNT' }); navigate('/'); }}>Delete everything</button>
            </>
          }
        >
          <p>This removes your applications, emails, history, chats and settings. It can't be undone.</p>
          <div className="field">
            <label htmlFor="confirm-del">Type DELETE to confirm</label>
            <input id="confirm-del" className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          </div>
        </Modal>
      )}
    </>
  );
}
