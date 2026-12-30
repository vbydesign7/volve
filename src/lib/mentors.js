import mentors from '../data/mentors.json';

/** Mentor list with any edits mentors made to their own profile, plus accounts created as mentors. */
export function allMentors(state) {
  // Mentors who have an account get their email, so job seekers can message them directly.
  const emailOf = (id) => Object.values(state.accounts).find((a) => a.role === 'mentor' && a.mentorId === id)?.email?.toLowerCase();
  const base = mentors.map((m) => ({ ...m, email: emailOf(m.id), ...(state.mentorProfiles[m.id] || {}) }));
  const extra = Object.values(state.accounts)
    .filter((a) => a.role === 'mentor' && a.mentorId && !mentors.some((m) => m.id === a.mentorId))
    .map((a) => ({
      id: a.mentorId, email: a.email.toLowerCase(), name: a.name, type: 'near-peer', currentRole: a.currentRole || 'Mentor', previousRole: '', industry: '',
      rating: null, placements: 0, bio: '', pending: true, ...(state.mentorProfiles[a.mentorId] || {}),
    }));
  return [...base, ...extra];
}
