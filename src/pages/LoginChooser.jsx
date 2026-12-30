import Icon from '../components/Icon.jsx';
import { Logo } from '../components/ui.jsx';
import { ROLES } from './Auth.jsx';

/** First step of login and sign-up: pick the account type, then go to that type's own login page. */
export default function LoginChooser({ mode }) {
  const signup = mode === 'signup';
  return (
    <div className="chooser-wrap">
      <header className="site-header"><Logo /><a className="btn btn-ghost" href="#/">Back to home</a></header>
      <main className="chooser">
        <span className="small muted">{signup ? 'Create your account' : 'Log in'}</span>
        <h1 className="role-question">Are you a job seeker, mentor or recruiter?</h1>
        <p className="muted">Each account type has its own {signup ? 'sign-up' : 'login'} and its own space.</p>
        <div className="chooser-grid">
          {ROLES.map((r) => (
            <a key={r.id} className="role-card chooser-card" href={`#/${signup ? 'signup' : 'login'}/${r.id}`}>
              <span className="feature-icon"><Icon name={r.icon} /></span>
              <strong>{r.label}</strong>
              <span className="small muted">{r.blurb}</span>
              <span className="small chooser-go">{signup ? 'Sign up' : 'Log in'} as a {r.label.toLowerCase()} <Icon name="arrowRight" size={12} /></span>
            </a>
          ))}
        </div>
        <p className="small muted">
          {signup ? <>Already have an account? <a href="#/login">Log in</a></> : <>New to volve.? <a href="#/signup">Create an account</a></>}
        </p>
      </main>
      <a className="admin-link" href="#/admin-login">Admin access</a>
    </div>
  );
}
