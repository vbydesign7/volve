import { useState } from 'react';
import { Logo, useToast } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, ROLE_HOME, DEMO_EMAILS } from '../lib/store.jsx';
import { ROLE_LOGIN } from '../lib/roles.js';
import { hashPassword, DEMO_PASSWORD } from '../lib/auth.js';
import { navigate } from '../lib/router.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLES = [
  { id: 'seeker', label: 'Job seeker', icon: 'briefcase', blurb: 'Track applications, follow up, learn and get support.' },
  { id: 'mentor', label: 'Mentor', icon: 'users', blurb: 'Help people make the move you made. Manage requests.' },
  { id: 'recruiter', label: 'Recruiter', icon: 'building', blurb: 'Update candidates, post jobs, earn the Responsive badge.' },
];

const SIDE = {
  seeker: ['One list for every application', 'Follow-up reminders after 10 quiet days', 'A knowledge base and AI help that use your real search'],
  mentor: ['See who wants your help and why', 'Accept requests and propose a time', 'Track your mentees who get hired'],
  recruiter: ['See candidates who applied to your company', 'Update a status once; candidates see it instantly', 'Post jobs to people actively searching'],
};

const LABEL = { seeker: 'job seeker', mentor: 'mentor', recruiter: 'recruiter', admin: 'admin' };

/** The login (or sign-up) page for one account type: /login/seeker, /login/mentor, /login/recruiter. */
export default function Auth({ mode, role }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const isLogin = mode === 'login';
  const [busy, setBusy] = useState(false);
  const meta = ROLES.find((r) => r.id === role);
  const [f, setF] = useState({ name: '', email: '', password: '', company: '', currentRole: '' });
  const [withSample, setWithSample] = useState(true);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const roleLabel = LABEL[role];

  const go = (user) => navigate(user.role === 'seeker' && !user.onboarded ? '/onboarding' : ROLE_HOME[user.role]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const err = {};
    if (!isLogin && !f.name.trim()) err.name = 'Enter your name';
    if (!EMAIL.test(f.email)) err.email = 'Enter a valid email address';
    if (f.password.length < 8) err.password = 'Use at least 8 characters';
    if (!isLogin && role === 'recruiter' && !f.company.trim()) err.company = 'Enter your company';
    if (!isLogin && role === 'mentor' && !f.currentRole.trim()) err.currentRole = 'Enter your current role';
    const existing = state.accounts[f.email.trim().toLowerCase()];
    if (!isLogin && existing) err.email = 'An account with this email already exists. Log in instead.';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    const pwHash = await hashPassword(f.email, f.password);
    setBusy(false);
    if (isLogin) {
      // Same message for unknown email and wrong password, so the page doesn't reveal which accounts exist.
      if (!existing || existing.pwHash !== pwHash) {
        setErrors({ form: 'Email or password is incorrect.' });
        return;
      }
      if (existing.role !== role) {
        setErrors({ form: `This account is a ${LABEL[existing.role]} account.`, wrongRole: existing.role });
        return;
      }
      dispatch({ type: 'LOG_IN', email: f.email.trim() });
      go(existing);
      return;
    }
    const fields = role === 'recruiter' ? { company: f.company.trim() } : role === 'mentor' ? { currentRole: f.currentRole.trim() } : {};
    dispatch({ type: 'SIGN_UP', role, name: f.name.trim(), email: f.email.trim(), withSample, fields, pwHash });
    toast(`Welcome, ${f.name.trim().split(' ')[0]}!`);
    navigate(role === 'seeker' ? '/onboarding' : ROLE_HOME[role]);
  };

  const demo = () => {
    dispatch({ type: 'DEMO_LOGIN', role });
    navigate(ROLE_HOME[role]);
  };

  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <Logo onDark />
        <div className="stack">
          <h2>{role === 'seeker' ? 'Stop wondering where your applications stand.' : role === 'mentor' ? 'Help someone make the move you made.' : 'Hire faster by keeping candidates in the loop.'}</h2>
          <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: 0, opacity: 0.9 }}>
            {SIDE[role].map((t) => (
              <li key={t} className="row" style={{ gap: 8 }}>
                <Icon name="check" size={16} /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="small" style={{ opacity: 0.7 }}>Demo accounts live only in this browser.</p>
      </aside>
      <main className="auth-main">
        <form className="auth-card" onSubmit={submit} noValidate>
          <a href={isLogin ? '#/login' : '#/signup'} className="small row" style={{ gap: 4, textDecoration: 'none' }}><Icon name="chevronLeft" size={14} /> Not a {roleLabel}? Choose another account type</a>
          <div className="auth-role-head">
            <span className="feature-icon"><Icon name={meta.icon} /></span>
            <div>
              <span className="small muted">{meta.label} account</span>
              <h1 style={{ margin: 0 }}>{isLogin ? `${meta.label} login` : `Create your ${roleLabel} account`}</h1>
            </div>
          </div>
          {errors.form && (
            <div className="banner warn small" role="alert">
              <span className="banner-icon"><Icon name="shield" size={14} /></span>
              <span>{errors.form} {errors.wrongRole && <a href={`#${ROLE_LOGIN[errors.wrongRole]}`}>Go to the {LABEL[errors.wrongRole]} login</a>}</span>
            </div>
          )}

          {!isLogin && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={f.name} onChange={set('name')} autoComplete="name" aria-invalid={Boolean(errors.name)} />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </div>
          )}
          {!isLogin && role === 'recruiter' && (
            <div className="field">
              <label htmlFor="company">Company</label>
              <input id="company" className="input" value={f.company} onChange={set('company')} autoComplete="organization" aria-invalid={Boolean(errors.company)} />
              {errors.company && <span className="error-text">{errors.company}</span>}
            </div>
          )}
          {!isLogin && role === 'mentor' && (
            <div className="field">
              <label htmlFor="currentRole">Your current role</label>
              <input id="currentRole" className="input" value={f.currentRole} onChange={set('currentRole')} placeholder="e.g. Product Manager at a fintech" aria-invalid={Boolean(errors.currentRole)} />
              {errors.currentRole && <span className="error-text">{errors.currentRole}</span>}
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{role === 'recruiter' ? 'Work email' : 'Email'}</label>
            <input id="email" type="email" className="input" value={f.email} onChange={set('email')} autoComplete="email" aria-invalid={Boolean(errors.email)} />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" value={f.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} aria-invalid={Boolean(errors.password)} aria-describedby="pw-hint" />
            <span id="pw-hint" className={errors.password ? 'error-text' : 'hint'}>{errors.password || 'At least 8 characters. Demo only: not sent anywhere.'}</span>
          </div>
          {!isLogin && role === 'seeker' && (
            <label className="checkbox">
              <input type="checkbox" checked={withSample} onChange={(e) => setWithSample(e.target.checked)} />
              <span>Start with sample applications <span className="muted">(recommended for a tour)</span></span>
            </label>
          )}
          {!isLogin && role !== 'seeker' && (
            <p className="hint">{role === 'mentor' ? 'Mentor profiles are reviewed by the volve. team before they appear to job seekers.' : 'Company accounts are verified by email domain before candidates are shown.'}</p>
          )}
          <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
            {isLogin ? `Log in as a ${roleLabel}` : `Create ${roleLabel} account`}
          </button>
          <button className="btn btn-secondary" type="button" onClick={demo}>
            Try the demo as a {roleLabel}
          </button>
          {isLogin && <p className="small muted demo-hint">Demo login: <strong>{DEMO_EMAILS[role]}</strong> · password <strong>{DEMO_PASSWORD}</strong></p>}
          <p className="small muted" style={{ textAlign: 'center' }}>
            {isLogin ? <>New here? <a href={`#/signup/${role}`}>Create a {roleLabel} account</a></> : <>Already have an account? <a href={`#/login/${role}`}>Log in</a></>}
          </p>
        </form>
      </main>
      <a className="admin-link" href="#/admin-login">Admin access</a>
    </div>
  );
}
