import { useState } from 'react';
import { Logo } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, DEMO_EMAILS } from '../lib/store.jsx';
import { hashPassword, DEMO_PASSWORD } from '../lib/auth.js';
import { navigate } from '../lib/router.js';

/** Staff-only entry point, kept apart from the public sign-up. Admin accounts can't be self-created. */
export default function AdminLogin() {
  const { state, dispatch } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const acct = state.accounts[email.trim().toLowerCase()];
    const pwHash = await hashPassword(email, password);
    if (!acct || acct.role !== 'admin' || acct.pwHash !== pwHash) {
      setError('Email or password is not recognised for admin access.');
      return;
    }
    dispatch({ type: 'LOG_IN', email: email.trim() });
    navigate('/admin');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <form className="card stack" style={{ width: 'min(420px, 100%)', padding: 32 }} onSubmit={submit} noValidate>
        <div className="row-between">
          <Logo />
          <span className="chip"><Icon name="shield" size={12} /> Staff only</span>
        </div>
        <div className="stack-sm">
          <h1>Admin access</h1>
          <p className="muted">For the volve. support and product team. Job seekers, mentors and recruiters <a href="#/login">log in here</a>.</p>
          <p className="small muted demo-hint">Demo: <strong>{DEMO_EMAILS.admin}</strong> · password <strong>{DEMO_PASSWORD}</strong>.</p>
        </div>
        <div className="field">
          <label htmlFor="a-email">Work email</label>
          <input id="a-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" aria-invalid={Boolean(error)} />
        </div>
        <div className="field">
          <label htmlFor="a-pw">Password</label>
          <input id="a-pw" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-invalid={Boolean(error)} />
          {error && <span className="error-text" role="alert">{error}</span>}
        </div>
        <button className="btn btn-primary btn-lg" type="submit">Log in to admin</button>
        <button className="btn btn-ghost" type="button" onClick={() => { dispatch({ type: 'DEMO_LOGIN', role: 'admin' }); navigate('/admin'); }}>
          Use the demo admin account
        </button>
        <p className="hint">Production: single sign-on with two-factor authentication and role-based permissions (Support, Moderator, Super admin).</p>
      </form>
    </div>
  );
}
