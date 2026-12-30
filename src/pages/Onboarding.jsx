import { useState } from 'react';
import { Logo, CopyBox } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';

const ROLES = ['Associate Product Manager', 'Product Manager', 'Product Analyst', 'Business Analyst', 'Business Systems Analyst', 'Product Owner', 'Operations Analyst', 'Other'];
const INDUSTRIES = ['SaaS', 'Fintech', 'Healthcare', 'Insurance', 'Edtech', 'Retail', 'Logistics', 'Any'];

export default function Onboarding() {
  const { state, dispatch } = useStore();
  const u = state.user;
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ targetRole: u.targetRole || ROLES[0], industry: u.industry || 'SaaS', location: u.location || '', switchingCareers: u.switchingCareers || false });

  const next = (e) => {
    e.preventDefault();
    dispatch({ type: 'UPDATE_USER', fields: f });
    setStep(2);
  };
  const finish = () => {
    dispatch({ type: 'UPDATE_USER', fields: { onboarded: true } });
    navigate('/app/dashboard');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="card" style={{ width: 'min(560px, 100%)', padding: 32 }}>
        <div className="row-between" style={{ marginBottom: 24 }}>
          <Logo />
          <span className="row small muted" style={{ gap: 12 }}>Step {step} of 2 <button type="button" className="btn btn-ghost btn-sm" onClick={() => { dispatch({ type: 'LOG_OUT' }); navigate('/login/seeker'); }}>Log out</button></span>
        </div>
        <div className="progress" aria-hidden="true" style={{ marginBottom: 24 }}>
          <span className="on" />
          <span className={step === 2 ? 'on' : ''} />
        </div>
        {step === 1 ? (
          <form className="stack" onSubmit={next}>
            <div className="stack-sm">
              <h1>What are you looking for?</h1>
              <p className="muted">This shapes your job list, mentor matches and AI suggestions.</p>
            </div>
            <div className="field">
              <label htmlFor="ob-role">Target role</label>
              <select id="ob-role" className="select" value={f.targetRole} onChange={(e) => setF({ ...f, targetRole: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-2">
              <div className="field">
                <label htmlFor="ob-ind">Industry</label>
                <select id="ob-ind" className="select" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })}>
                  {INDUSTRIES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ob-loc">Location</label>
                <input id="ob-loc" className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="e.g. Orlando, FL or Remote" />
              </div>
            </div>
            <label className="checkbox">
              <input type="checkbox" checked={f.switchingCareers} onChange={(e) => setF({ ...f, switchingCareers: e.target.checked })} />
              <span>I'm switching careers into this role</span>
            </label>
            <button className="btn btn-primary btn-lg" type="submit">
              Continue <Icon name="arrowRight" size={18} />
            </button>
          </form>
        ) : (
          <div className="stack">
            <div className="stack-sm">
              <h1>Your forwarding address</h1>
              <p className="muted">Forward application emails here and volve. updates your list automatically.</p>
            </div>
            <CopyBox value={u.forwardingAddress} />
            <div className="banner neutral">
              <span className="banner-icon">
                <Icon name="mail" size={16} />
              </span>
              <div className="stack-sm small">
                <strong>Set it once in Gmail</strong>
                <span>Settings → Filters → Create filter. In "Has the words" enter: <code>application OR interview OR candidate</code>. Choose "Forward it to" this address.</span>
                <span className="muted">In this demo, use the Inbox page to paste emails instead.</span>
              </div>
            </div>
            <div className="row-between">
              <button className="btn btn-ghost" onClick={() => setStep(1)}>
                <Icon name="chevronLeft" size={16} /> Back
              </button>
              <button className="btn btn-primary btn-lg" onClick={finish}>
                Go to my dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
