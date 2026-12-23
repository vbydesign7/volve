import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { Logo, Avatar, useToast } from './ui.jsx';
import FeedbackModal from './FeedbackModal.jsx';
import { useStore } from '../lib/store.jsx';
import { isFollowUpDue } from '../lib/rules.js';
import { checkAI } from '../lib/ai.js';
import { navigate } from '../lib/router.js';

const SEEKER_NAV = [
  { to: '/app/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/app/applications', label: 'My Applications', icon: 'list' },
  { to: '/app/inbox', label: 'Inbox', icon: 'inbox', count: 'review' },
  { to: '/app/follow-ups', label: 'Follow-ups', icon: 'bell', count: 'due' },
  { section: 'Grow' },
  { to: '/app/jobs', label: 'Jobs', icon: 'briefcase' },
  { to: '/app/mentors', label: 'Mentors', icon: 'users' },
  { to: '/app/companion', label: 'AI Companion', icon: 'sparkle' },
  { section: 'Account' },
  { to: '/app/settings', label: 'Settings & Privacy', icon: 'settings' },
];

const ADMIN_NAV = [
  { to: '/app/admin', label: 'Admin console', icon: 'shield', count: 'review' },
  { to: '/app/settings', label: 'Settings & Privacy', icon: 'settings' },
];

export default function Layout({ path, children }) {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [ai, setAi] = useState(null);
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    checkAI().then((ok) => alive && setAi(ok));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => setOpen(false), [path]);

  const counts = {
    due: state.applications.filter((a) => isFollowUpDue(a)).length,
    review: state.emails.filter((e) => e.state === 'needs_review').length,
  };
  const nav = state.viewAs === 'admin' ? ADMIN_NAV : SEEKER_NAV;
  const isActive = (to) => path === to || (to !== '/app/dashboard' && path.startsWith(to + '/'));
  const screen = (nav.find((n) => n.to && isActive(n.to)) || {}).label || 'volve.';

  const switchView = (v) => {
    dispatch({ type: 'SET_VIEW_AS', viewAs: v });
    navigate(v === 'admin' ? '/app/admin' : '/app/dashboard');
    toast(v === 'admin' ? 'Viewing as Admin' : 'Viewing as Job seeker');
  };

  return (
    <div className={`shell${open ? ' open' : ''}`}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Main navigation">
        <Logo onDark href="#/app/dashboard" />
        <nav>
          {nav.map((item, i) =>
            item.section ? (
              <div key={i} className="nav-section">
                {item.section}
              </div>
            ) : (
              <a key={item.to} href={`#${item.to}`} className={`nav-item${isActive(item.to) ? ' active' : ''}`} aria-current={isActive(item.to) ? 'page' : undefined}>
                <Icon name={item.icon} />
                {item.label}
                {item.count && counts[item.count] > 0 && (
                  <span className="count" aria-label={`${counts[item.count]} pending`}>
                    {counts[item.count]}
                  </span>
                )}
              </a>
            ),
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <Avatar name={state.user?.name} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: '#fff' }}>{state.user?.name}</div>
              <div style={{ opacity: 0.75, overflow: 'hidden', textOverflow: 'ellipsis' }}>{state.viewAs === 'admin' ? 'Super admin (demo)' : 'Job seeker'}</div>
            </div>
          </div>
          <a className="nav-item" href="#/">
            <Icon name="logout" /> Back to site
          </a>
        </div>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <span className="grow" />
          <span className={`ai-pill${ai ? '' : ' demo'}`} role="status" aria-label={ai ? 'AI live' : 'AI demo mode'} title={ai ? 'AI features use Claude' : 'No API key set: AI features use built-in rules and templates'}>
            <span className="dot" aria-hidden="true" />
            <span className="ai-text">{ai === null ? 'Checking AI…' : ai ? 'AI: Live' : 'AI: Demo mode'}</span>
          </span>
          <div className="segmented" role="group" aria-label="View as">
            <button aria-pressed={state.viewAs === 'seeker'} onClick={() => switchView('seeker')}>
              Job seeker
            </button>
            <button aria-pressed={state.viewAs === 'admin'} onClick={() => switchView('admin')}>
              Admin
            </button>
          </div>
          <button className="btn btn-sm btn-secondary" onClick={() => setFeedback(true)} aria-label="Give feedback on this screen">
            <Icon name="message" size={14} /> <span className="hide-sm">Feedback</span>
          </button>
        </header>
        <main id="main" className="content" tabIndex={-1}>
          {children}
        </main>
      </div>
      {feedback && <FeedbackModal screen={screen} onClose={() => setFeedback(false)} />}
    </div>
  );
}
