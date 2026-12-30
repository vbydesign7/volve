// Role separation: each portal belongs to exactly one role. Pure functions so they can be unit tested.
export const ROLE_HOME = { seeker: '/app/dashboard', mentor: '/mentor/dashboard', recruiter: '/recruiter/dashboard', admin: '/admin' };
/** Each account type has its own login page. */
export const ROLE_LOGIN = { seeker: '/login/seeker', mentor: '/login/mentor', recruiter: '/login/recruiter', admin: '/admin-login' };
const PORTAL = { '/app': 'seeker', '/mentor': 'mentor', '/recruiter': 'recruiter', '/admin': 'admin' };

/** Which role owns this path, or null for public pages. */
export function portalFor(path) {
  const seg = '/' + (path.split('/')[1] || '').split('?')[0];
  return PORTAL[seg] || null;
}

/** Where to send someone who opens `path`, or null if they may stay. */
export function guardRedirect(path, user) {
  const portal = portalFor(path);
  if (portal && !user) return ROLE_LOGIN[portal];
  if (portal && user.role !== portal) return ROLE_HOME[user.role];
  if (portal === 'seeker' && !user.onboarded) return '/onboarding';
  if (path === '/onboarding' && (!user || user.role !== 'seeker')) return user ? ROLE_HOME[user.role] : '/login';
  return null;
}
