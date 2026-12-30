import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { Logo, Avatar } from './ui.jsx';
import FeedbackModal from './FeedbackModal.jsx';
import { useStore, ROLE_HOME, seekerBuckets } from '../lib/store.jsx';
import { companyCandidates, isWaiting, conversationsFor } from '../lib/recruiting.js';
import { isFollowUpDue } from '../lib/rules.js';
import { checkAI } from '../lib/ai.js';
import { navigate } from '../lib/router.js';
import { ROLE_LOGIN } from '../lib/roles.js';

// Each role sees only its own portal. There is no in-app switch between roles.
const NAV = {
  seeker: [
    { to: '/app/dashboard', label: 'Home', icon: 'home' },
    { to: '/app/tracker', label: 'Job tracker', icon: 'list' },
    { to: '/app/sessions', label: 'Mentorship group sessions', icon: 'calendar' },
    { to: '/app/mentors', label: 'Mentorship', icon: 'users' },
    { to: '/app/network', label: 'Network', icon: 'network', count: 'convUnread' },
    { to: '/app/learn', label: 'Knowledge articles', icon: 'book' },
    { to: '/app/blog', label: 'Blog', icon: 'pen' },
    { section: 'Tools' },
    { to: '/app/inbox', label: 'Inbox', icon: 'inbox', count: 'review' },
    { to: '/app/follow-ups', label: 'Follow-ups', icon: 'bell', count: 'due' },
    { to: '/app/companion', label: 'AI Companion', icon: 'sparkle' },
    { section: 'Account' },
    { to: '/app/settings', label: 'Settings & Privacy', icon: 'settings' },
  ],
  mentor: [
    { to: '/mentor/dashboard', label: 'Home', icon: 'home' },
    { to: '/mentor/requests', label: 'Requests', icon: 'inbox', count: 'mentorPending' },
    { to: '/mentor/mentees', label: 'Mentees', icon: 'users' },
    { to: '/mentor/calendar', label: 'Calendar', icon: 'calendar' },
    { to: '/mentor/sessions', label: 'Group sessions', icon: 'video' },
    { to: '/mentor/connections', label: 'Connections', icon: 'network', count: 'convUnread' },
    { to: '/mentor/profile', label: 'My mentor profile', icon: 'user' },
    { to: '/mentor/impact', label: 'Impact', icon: 'chart' },
    { section: 'Account' },
    { to: '/mentor/settings', label: 'Settings', icon: 'settings' },
  ],
  recruiter: [
    { to: '/recruiter/dashboard', label: 'Home', icon: 'home' },
    { to: '/recruiter/candidates', label: 'Candidate tracker', icon: 'list', count: 'waitingCands' },
    { to: '/recruiter/jobs', label: 'Job posts', icon: 'briefcase' },
    { to: '/recruiter/talent', label: 'Talent search', icon: 'search' },
    { to: '/recruiter/messages', label: 'Messages', icon: 'message', count: 'convUnread' },
    { to: '/recruiter/company', label: 'Company page', icon: 'building' },
    { to: '/recruiter/insights', label: 'Insights', icon: 'chart' },
    { section: 'Account' },
    { to: '/recruiter/settings', label: 'Settings', icon: 'settings' },
  ],
  admin: [
    { to: '/admin', label: 'Admin console', icon: 'shield', count: 'review' },
    { to: '/admin/settings', label: 'Settings', icon: 'settings' },
  ],
};

const ROLE_LABEL = { seeker: 'Job seeker', mentor: 'Mentor', recruiter: 'Recruiter', admin: 'Super admin (demo)' };

export default function Layout({ path, children }) {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [ai, setAi] = useState(null);
  const role = state.user?.role || 'seeker';

  useEffect(() => {
    let alive = true;
    checkAI().then((ok) => alive && setAi(ok));
    return () => { alive = false; };
  }, []);
  useEffect(() => setOpen(false), [path]);

  const counts = {
    due: state.applications.filter((a) => isFollowUpDue(a)).length,
    review: (role === 'admin' ? seekerBuckets(state).flatMap((b) => b.data.emails) : state.emails).filter((e) => e.state === 'needs_review').length,
    waitingCands: role === 'recruiter' ? companyCandidates(state, state.user.company).filter((c) => isWaiting(c)).length : 0,
    convUnread: state.user ? conversationsFor(state.conversations, state.user.email.toLowerCase()).reduce((n, c) => n + c.unread, 0) : 0,
    mentorPending: state.mentorRequests.filter((r) => r.mentorId === state.user?.mentorId && r.state === 'requested').length,
  };
  const nav = NAV[role];
  const home = ROLE_HOME[role];
  const clean = path.split('?')[0];
  const isActive = (to) => clean === to || (to !== home && clean.startsWith(to + '/'));
  const screen = (nav.find((n) => n.to && isActive(n.to)) || {}).label || 'volve.';
  const sub = role === 'recruiter' ? state.user?.company : role === 'mentor' ? 'Mentor' : ROLE_LABEL[role];

  const logOut = () => {
    dispatch({ type: 'LOG_OUT' });
    navigate(ROLE_LOGIN[role]);
  };

  return (
    <div className={`shell${open ? ' open' : ''}`}>
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className="sidebar" aria-label="Main navigation">
        <Logo onDark href={`#${home}`} />
        <nav>
          {nav.map((item, i) =>
            item.section ? (
              <div key={i} className="nav-section">{item.section}</div>
            ) : (
              <a key={item.to} href={`#${item.to}`} className={`nav-item${isActive(item.to) ? ' active' : ''}`} aria-current={isActive(item.to) ? 'page' : undefined}>
                <Icon name={item.icon} />
                {item.label}
                {item.count && counts[item.count] > 0 && <span className="count" aria-label={`${counts[item.count]} pending`}>{counts[item.count]}</span>}
              </a>
            ),
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <Avatar name={state.user?.name} src={state.user?.photo} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: '#fff' }}>{state.user?.name}</div>
              <div style={{ opacity: 0.75, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
            </div>
          </div>
          <button className="nav-item" style={{ border: 0, background: 'transparent', cursor: 'pointer', width: '100%', font: 'inherit' }} onClick={logOut}>
            <Icon name="logout" /> Log out
          </button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <span className="grow" />
          <span className={`ai-pill${ai ? '' : ' demo'}`} role="status" aria-label={ai ? 'AI live' : 'AI demo mode'} title={ai ? 'AI features use Claude' : 'No API key set: AI features use built-in rules and templates'}>
            <span className="dot" aria-hidden="true" />
            <span className="ai-text">{ai === null ? 'Checking AI…' : ai ? 'AI: Live' : 'AI: Demo mode'}</span>
          </span>
          <span className="role-chip hide-sm"><Icon name={role === 'admin' ? 'shield' : role === 'recruiter' ? 'building' : role === 'mentor' ? 'users' : 'briefcase'} size={12} /> {ROLE_LABEL[role]}</span>
          <button className="btn btn-sm btn-secondary" onClick={() => setFeedback(true)} aria-label="Give feedback on this screen">
            <Icon name="message" size={14} /> <span className="hide-sm">Feedback</span>
          </button>
        </header>
        <main id="main" className="content" tabIndex={-1}>{children}</main>
      </div>
      {feedback && <FeedbackModal screen={`${ROLE_LABEL[role]} · ${screen}`} onClose={() => setFeedback(false)} />}
    </div>
  );
}
