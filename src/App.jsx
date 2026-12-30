import { useEffect } from 'react';
import { StoreProvider, useStore } from './lib/store.jsx';
import { portalFor, guardRedirect } from './lib/roles.js';
import { ToastProvider } from './components/ui.jsx';
import { useRoute, match, navigate } from './lib/router.js';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import LoginChooser from './pages/LoginChooser.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import Inbox from './pages/Inbox.jsx';
import FollowUps from './pages/FollowUps.jsx';
import JobTracker from './pages/JobTracker.jsx';
import Mentors from './pages/Mentors.jsx';
import Learn from './pages/Learn.jsx';
import Sessions from './pages/Sessions.jsx';
import Network from './pages/Network.jsx';
import Blog from './pages/Blog.jsx';
import BlogPost from './pages/BlogPost.jsx';
import BlogWrite from './pages/BlogWrite.jsx';
import Article from './pages/Article.jsx';
import Companion from './pages/Companion.jsx';
import Settings from './pages/Settings.jsx';
import Admin from './pages/Admin.jsx';
import MentorHome from './pages/mentor/MentorHome.jsx';
import MentorRequests from './pages/mentor/MentorRequests.jsx';
import Mentees from './pages/mentor/Mentees.jsx';
import MentorCalendar from './pages/mentor/MentorCalendar.jsx';
import MentorSessions from './pages/mentor/MentorSessions.jsx';
import Connections from './pages/mentor/Connections.jsx';
import Impact from './pages/mentor/Impact.jsx';
import VideoRoom from './pages/VideoRoom.jsx';
import MentorProfile from './pages/mentor/MentorProfile.jsx';
import RecruiterHome from './pages/recruiter/RecruiterHome.jsx';
import CandidateTracker from './pages/recruiter/CandidateTracker.jsx';
import TalentSearch from './pages/recruiter/TalentSearch.jsx';
import RecruiterMessages from './pages/recruiter/RecruiterMessages.jsx';
import CompanyPage from './pages/recruiter/CompanyPage.jsx';
import Insights from './pages/recruiter/Insights.jsx';
import RecruiterJobs from './pages/recruiter/RecruiterJobs.jsx';
import NotFound from './pages/NotFound.jsx';

// Route table: [pattern, component, title, role allowed]
const ROUTES = [
  ['/app/dashboard', Dashboard, 'Home', 'seeker'],
  ['/app/tracker', () => <JobTracker view="general" />, 'Job tracker', 'seeker'],
  ['/app/tracker/master', () => <JobTracker view="master" />, 'Job tracker · Master list', 'seeker'],
  ['/app/applications/:id', ApplicationDetail, 'Application', 'seeker'],
  ['/app/inbox', Inbox, 'Inbox', 'seeker'],
  ['/app/follow-ups', FollowUps, 'Follow-ups', 'seeker'],
  ['/app/sessions', Sessions, 'Mentorship group sessions', 'seeker'],
  ['/app/mentors', Mentors, 'Mentorship', 'seeker'],
  ['/app/network', () => <Network view="messages" />, 'Network · Messages', 'seeker'],
  ['/app/network/profile', () => <Network view="profile" />, 'Network · My profile', 'seeker'],
  ['/app/blog', Blog, 'Blog', 'seeker'],
  ['/app/blog/new', BlogWrite, 'Write a post', 'seeker'],
  ['/app/blog/:slug', BlogPost, 'Blog', 'seeker'],
  ['/app/blog/:slug/edit', BlogWrite, 'Edit post', 'seeker'],
  ['/app/learn', Learn, 'Knowledge articles', 'seeker'],
  ['/app/learn/:slug', Article, 'Article', 'seeker'],
  ['/app/companion', Companion, 'AI Companion', 'seeker'],
  ['/app/settings', Settings, 'Settings & Privacy', 'seeker'],
  ['/mentor/dashboard', MentorHome, 'Home', 'mentor'],
  ['/mentor/requests', MentorRequests, 'Requests', 'mentor'],
  ['/mentor/mentees', Mentees, 'Mentees', 'mentor'],
  ['/mentor/calendar', MentorCalendar, 'Calendar', 'mentor'],
  ['/mentor/sessions', MentorSessions, 'Group sessions', 'mentor'],
  ['/mentor/connections', Connections, 'Connections', 'mentor'],
  ['/mentor/impact', Impact, 'Impact', 'mentor'],
  ['/mentor/room/:id', VideoRoom, 'Video session', 'mentor'],
  ['/app/room/:id', VideoRoom, 'Video session', 'seeker'],
  ['/mentor/profile', MentorProfile, 'Mentor profile', 'mentor'],
  ['/mentor/settings', Settings, 'Settings', 'mentor'],
  ['/recruiter/dashboard', RecruiterHome, 'Home', 'recruiter'],
  ['/recruiter/candidates', () => <CandidateTracker view="board" />, 'Candidate tracker · Board', 'recruiter'],
  ['/recruiter/candidates/list', () => <CandidateTracker view="list" />, 'Candidate tracker · Master list', 'recruiter'],
  ['/recruiter/talent', TalentSearch, 'Talent search', 'recruiter'],
  ['/recruiter/messages', RecruiterMessages, 'Messages', 'recruiter'],
  ['/recruiter/company', CompanyPage, 'Company page', 'recruiter'],
  ['/recruiter/insights', Insights, 'Insights', 'recruiter'],
  ['/recruiter/jobs', RecruiterJobs, 'Job posts', 'recruiter'],
  ['/recruiter/settings', Settings, 'Settings', 'recruiter'],
  ['/admin', Admin, 'Admin console', 'admin'],
  ['/admin/settings', Settings, 'Settings', 'admin'],
];

function Routes() {
  const path = useRoute();
  const { state } = useStore();
  const user = state.user;
  const portal = portalFor(path);

  // Guards: signed out → the right login page; wrong role → that role's own home.
  // Old links from earlier versions point at the Job tracker views.
  const ALIAS = { '/app/applications': '/app/tracker/master', '/app/jobs': '/app/tracker', '/mentor/messages': '/mentor/connections' };
  const redirect = guardRedirect(path, user) || ALIAS[path.split('?')[0]] || null;

  useEffect(() => {
    if (redirect) navigate(redirect);
  }, [redirect]);

  let title = 'volve.';
  let page = null;
  if (redirect) page = null;
  else if (path === '/') page = <Landing />;
  else if (path === '/signup' || path === '/login') page = <LoginChooser key={path} mode={path.slice(1)} />;
  else if (match('/login/:role', path) || match('/signup/:role', path)) {
    const [, mode, role] = path.split('?')[0].split('/');
    page = ['seeker', 'mentor', 'recruiter'].includes(role) ? <Auth key={path} mode={mode} role={role} /> : role === 'admin' ? (navigate('/admin-login'), null) : <NotFound standalone />;
  }
  else if (path === '/admin-login') page = <AdminLogin />;
  else if (path === '/onboarding') page = <Onboarding />;
  else if (portal) {
    for (const [pattern, Comp, label, role] of ROUTES) {
      const params = match(pattern, path);
      if (params && role === user.role) {
        title = `${label} · volve.`;
        page = <Layout path={path}><Comp {...params} /></Layout>;
        break;
      }
    }
    if (!page) page = <Layout path={path}><NotFound /></Layout>;
  } else page = <NotFound standalone />;

  useEffect(() => {
    document.title = title;
  }, [title]);
  return page;
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Routes />
      </ToastProvider>
    </StoreProvider>
  );
}
