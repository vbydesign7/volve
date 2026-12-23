import { useEffect } from 'react';
import { StoreProvider, useStore } from './lib/store.jsx';
import { ToastProvider } from './components/ui.jsx';
import { useRoute, match, navigate } from './lib/router.js';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Applications from './pages/Applications.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import Inbox from './pages/Inbox.jsx';
import FollowUps from './pages/FollowUps.jsx';
import Jobs from './pages/Jobs.jsx';
import Mentors from './pages/Mentors.jsx';
import Companion from './pages/Companion.jsx';
import Settings from './pages/Settings.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';

const APP_ROUTES = [
  ['/app/dashboard', Dashboard, 'Dashboard'],
  ['/app/applications', Applications, 'My Applications'],
  ['/app/applications/:id', ApplicationDetail, 'Application'],
  ['/app/inbox', Inbox, 'Inbox'],
  ['/app/follow-ups', FollowUps, 'Follow-ups'],
  ['/app/jobs', Jobs, 'Jobs'],
  ['/app/mentors', Mentors, 'Mentors'],
  ['/app/companion', Companion, 'AI Companion'],
  ['/app/settings', Settings, 'Settings & Privacy'],
  ['/app/admin', Admin, 'Admin console'],
];

function Routes() {
  const path = useRoute();
  const { state } = useStore();
  const inApp = path.startsWith('/app');
  const needsAuth = (inApp || path === '/onboarding') && !state.user;
  const needsOnboarding = inApp && state.user && !state.user.onboarded;

  useEffect(() => {
    if (needsAuth) navigate('/signup');
    else if (needsOnboarding) navigate('/onboarding');
  }, [needsAuth, needsOnboarding]);

  let title = 'volve.';
  let page = null;
  if (path === '/') page = <Landing />;
  else if (path === '/signup' || path === '/login') page = <Auth mode={path.slice(1)} />;
  else if (path === '/onboarding') page = state.user ? <Onboarding /> : null;
  else if (inApp && state.user && state.user.onboarded) {
    for (const [pattern, Comp, label] of APP_ROUTES) {
      const params = match(pattern, path);
      if (params) {
        title = `${label} · volve.`;
        page = (
          <Layout path={path}>
            <Comp {...params} />
          </Layout>
        );
        break;
      }
    }
    if (!page) page = <Layout path={path}><NotFound /></Layout>;
  } else if (!inApp) page = <NotFound standalone />;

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
