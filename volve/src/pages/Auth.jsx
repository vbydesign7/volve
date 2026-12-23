import { useState } from 'react';
import { Logo, useToast } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Auth({ mode }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const isLogin = mode === 'login';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [withSample, setWithSample] = useState(true);
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!isLogin && !name.trim()) err.name = 'Enter your name';
    if (!EMAIL.test(email)) err.email = 'Enter a valid email address';
    if (password.length < 8) err.password = 'Use at least 8 characters';
    setErrors(err);
    if (Object.keys(err).length) return;
    if (isLogin) {
      if (state.user && state.user.email.toLowerCase() === email.toLowerCase()) {
        navigate(state.user.onboarded ? '/app/dashboard' : '/onboarding');
      } else {
        setErrors({ email: 'No account with this email in this browser. Sign up instead.' });
      }
      return;
    }
    dispatch({ type: 'SIGN_UP', name: name.trim(), email: email.trim(), withSample });
    toast(`Welcome, ${name.trim().split(' ')[0]}!`);
    navigate('/onboarding');
  };

  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <Logo onDark />
        <div className="stack">
          <h2>Stop wondering where your applications stand.</h2>
          <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: 0, opacity: 0.9 }}>
            {['One list for every application', 'Follow-up reminders after 10 quiet days', 'AI drafts you approve, never auto-sent'].map((t) => (
              <li key={t} className="row" style={{ gap: 8 }}>
                <Icon name="check" size={16} /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="small" style={{ opacity: 0.7 }}>
          Demo accounts live only in this browser.
        </p>
      </aside>
      <main className="auth-main">
        <form className="auth-card" onSubmit={submit} noValidate>
          <div className="stack-sm">
            <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
            <p className="muted">{isLogin ? 'Log in to see your applications.' : 'Free. Takes under a minute.'}</p>
          </div>
          {!isLogin && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-err' : undefined} />
              {errors.name && <span id="name-err" className="error-text">{errors.name}</span>}
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-err' : undefined} />
            {errors.email && <span id="email-err" className="error-text">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isLogin ? 'current-password' : 'new-password'} aria-invalid={Boolean(errors.password)} aria-describedby="pw-hint" />
            <span id="pw-hint" className={errors.password ? 'error-text' : 'hint'}>
              {errors.password || 'At least 8 characters. Demo only: not sent anywhere.'}
            </span>
          </div>
          {!isLogin && (
            <label className="checkbox">
              <input type="checkbox" checked={withSample} onChange={(e) => setWithSample(e.target.checked)} />
              <span>
                Start with sample applications <span className="muted">(recommended for a tour)</span>
              </span>
            </label>
          )}
          <button className="btn btn-primary btn-lg" type="submit">
            {isLogin ? 'Log in' : 'Create account'}
          </button>
          <p className="small muted" style={{ textAlign: 'center' }}>
            {isLogin ? (
              <>
                New here? <a href="#/signup">Create an account</a>
              </>
            ) : (
              <>
                Already have an account? <a href="#/login">Log in</a>
              </>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}
