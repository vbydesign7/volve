import Icon from '../components/Icon.jsx';
import { Logo, StatusBadge } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';

const FEATURES = [
  { icon: 'inbox', title: 'Tracks itself from your inbox', text: 'Forward application emails to your volve. address. AI reads each one and updates the right application.' },
  { icon: 'list', title: 'Every application in one list', text: 'Company, role, status, days since the last update. No more spreadsheet, no more guessing.' },
  { icon: 'bell', title: 'Follow up at the right time', text: 'After 10 quiet days volve. reminds you, shows the recruiter, and drafts the email for you to edit.' },
  { icon: 'briefcase', title: 'Fresh jobs first', text: 'Listings posted in the last 48 hours sit at the top, when applying early matters most.' },
  { icon: 'users', title: 'Mentors who made your move', text: 'Talk to people who switched into the role you want 1–3 years ago.' },
  { icon: 'shield', title: 'Your data, your call', text: 'Export or delete everything anytime. Nothing is shared without your consent.' },
];

export default function Landing() {
  const { state, dispatch } = useStore();
  const startDemo = () => {
    if (!state.user) {
      dispatch({ type: 'SIGN_UP', name: 'Alex Rivera', email: 'alex@example.com', withSample: true });
      dispatch({ type: 'UPDATE_USER', fields: { onboarded: true, targetRole: 'Associate Product Manager', industry: 'SaaS', location: 'Orlando, FL', switchingCareers: true } });
    }
    navigate('/app/dashboard');
  };
  return (
    <div>
      <header className="site-header">
        <Logo />
        <nav className="row" aria-label="Site">
          {state.user ? (
            <a className="btn btn-primary" href="#/app/dashboard">
              Open my dashboard
            </a>
          ) : (
            <>
              <a className="btn btn-ghost" href="#/login">
                Log in
              </a>
              <a className="btn btn-primary" href="#/signup">
                Sign up free
              </a>
            </>
          )}
        </nav>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow">
            <Icon name="sparkle" size={14} /> For job seekers after a layoff
          </span>
          <h1>Know where every application stands.</h1>
          <p className="lede">
            volve. tracks your applications from your inbox, tells you when to follow up and who to contact, and gives you AI help that uses your real search, not generic advice.
          </p>
          <div className="row" style={{ marginTop: 32 }}>
            <button className="btn btn-primary btn-lg" onClick={startDemo}>
              Try the live demo <Icon name="arrowRight" size={18} />
            </button>
            <a className="btn btn-secondary btn-lg" href="#/signup">
              Create my account
            </a>
          </div>
          <p className="small muted" style={{ marginTop: 16 }}>
            The demo loads a sample search. Everything stays in your browser.
          </p>
        </div>
        <div className="preview" aria-label="Product preview">
          <div className="preview-inner">
            <div className="row-between">
              <strong style={{ color: 'var(--forest)' }}>My Applications</strong>
              <span className="chip">3 follow-ups due</span>
            </div>
            {[
              ['Northwind Labs', 'Associate Product Manager', 'Interviewing'],
              ['Lumen Analytics', 'Product Analyst', 'Interview Invitation'],
              ['Cedar Financial', 'Business Systems Analyst', 'Sent'],
              ['Kestrel AI', 'Product Analyst, Growth', 'Offer'],
              ['Harbor & Pine', 'Revenue Operations Analyst', 'Rejected'],
            ].map(([c, r, s]) => (
              <div key={c} className="row-between card card-tight" style={{ padding: '10px 14px' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--forest)' }}>{c}</div>
                  <div className="small muted">{r}</div>
                </div>
                <StatusBadge status={s} />
              </div>
            ))}
            <div className="banner ai" style={{ padding: 12 }}>
              <span className="banner-icon">
                <Icon name="sparkle" size={16} />
              </span>
              <span className="small">
                <strong>Next best action:</strong> follow up with Bluepeak Health. 12 days with no reply.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <div className="grid grid-3" style={{ marginTop: 32 }}>
          {[
            ['Forward your emails', 'Set a Gmail or Outlook filter once, or paste an email. volve. reads confirmations, rejections and interview invites.'],
            ['See it all in one place', 'Every application with its real status and how long it has been quiet.'],
            ['Act at the right moment', 'Get reminded after 10 days, see the recruiter, and send an AI-drafted follow-up you approve.'],
          ].map(([t, d], i) => (
            <div key={t} className="stack-sm">
              <span className="step-num">{i + 1}</span>
              <h3 style={{ marginTop: 8 }}>{t}</h3>
              <p className="muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="features">
        <h2 id="features">Built for a calmer, smarter search</h2>
        <div className="grid grid-3" style={{ marginTop: 32 }}>
          {FEATURES.map((f) => (
            <div key={f.title} className="card stack-sm">
              <span className="feature-icon">
                <Icon name={f.icon} />
              </span>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="cta-band">
          <div className="stack-sm">
            <h2>The job search you don't have to do alone.</h2>
            <p style={{ opacity: 0.85 }}>Start with the tracker. Add mentors and AI help when you need them.</p>
          </div>
          <button className="btn btn-lg" style={{ background: 'var(--cloud)', color: 'var(--forest)' }} onClick={startDemo}>
            Try the live demo
          </button>
        </div>
      </section>

      <footer className="site-footer">
        volve. is a portfolio project by Vibhav Desai · Release 1 · Sample data only, no real companies or people.
      </footer>
    </div>
  );
}
