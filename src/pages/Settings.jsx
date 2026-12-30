import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { CopyBox, Switch, Modal, useToast } from '../components/ui.jsx';
import { useStore, exportData, makeForwardingAddress } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { ROLE_LOGIN } from '../lib/roles.js';

export default function Settings() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const u = state.user;
  const seeker = u.role === 'seeker';
  const FIELDS = {
    seeker: [['name', 'Full name'], ['targetRole', 'Target role'], ['industry', 'Industry'], ['location', 'Location']],
    mentor: [['name', 'Full name'], ['email', 'Email']],
    recruiter: [['name', 'Full name'], ['email', 'Work email'], ['company', 'Company']],
    admin: [['name', 'Display name']],
  }[u.role];
  const [profile, setProfile] = useState(Object.fromEntries(FIELDS.map(([k]) => [k, u[k] || ''])));
  const logOut = () => { dispatch({ type: 'LOG_OUT' }); navigate(ROLE_LOGIN[u.role]); };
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
          <h1>{seeker ? 'Settings & Privacy' : 'Settings'}</h1>
          <p>{seeker ? 'Your profile, your forwarding address and full control over your data.' : 'Your account details.'}</p>
        </div>
        <button className="btn btn-secondary" onClick={logOut}><Icon name="logout" size={16} /> Log out</button>
      </div>
      <div className="grid grid-2">
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'UPDATE_USER', fields: profile }); toast('Profile saved'); }}>
          <h2>Profile</h2>
          {FIELDS.map(([k, l]) => (
            <div className="field" key={k}>
              <label htmlFor={`p-${k}`}>{l}</label>
              <input id={`p-${k}`} className="input" value={profile[k] || ''} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />
            </div>
          ))}
          <div><button className="btn btn-primary" type="submit">Save profile</button></div>
        </form>

        {seeker ? (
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
        ) : (
          <div className="card stack">
            <h2>Access</h2>
            <p className="muted">{u.role === 'admin' ? 'You are signed in to the staff console. Job-seeker, mentor and recruiter tools are not available from this account.' : u.role === 'recruiter' ? `You see only candidates who applied to ${u.company}, and only the status of each application.` : 'You see only the requests job seekers send you, plus the progress they choose to share.'}</p>
          </div>
        )}
      </div>

      {u.role !== 'admin' && <div className="card stack">
        <h2>Your data</h2>
        <p className="muted">Everything in this demo lives in your browser. Download it any time, or delete it for good.</p>
        <div className="row">
          <button className="btn btn-secondary" onClick={download}><Icon name="download" size={16} /> Download my data (JSON)</button>
          {seeker && <button className="btn btn-ghost" onClick={() => { dispatch({ type: 'LOAD_SAMPLE' }); toast('Sample data loaded'); }}>Load sample data</button>}
          <button className="btn btn-danger" onClick={() => setDeleting(true)}><Icon name="trash" size={16} /> Delete my account</button>
        </div>
      </div>}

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
          <p>{seeker ? 'This removes your applications, emails, history, chats and settings.' : 'This removes your account and everything you created with it.'} It can't be undone.</p>
          <div className="field">
            <label htmlFor="confirm-del">Type DELETE to confirm</label>
            <input id="confirm-del" className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          </div>
        </Modal>
      )}
    </>
  );
}
