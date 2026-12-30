// Mentorship request form: the fields people can ask for, and how mentors are matched. Pure and unit-tested.
export const FIELDS = [
  'Product management',
  'Software engineering',
  'Data & analytics',
  'UX & design',
  'Business & systems analysis',
  'Project & program management',
  'Operations',
  'Finance & billing',
  'Sales & customer success',
  'Marketing',
  'Leadership',
  'Education',
];
export const LEVELS = ['Exploring the field', 'Actively switching', 'New in the role (under 2 years)', 'Growing toward a promotion'];
export const FORMATS = ['1:1 video calls', 'Messages only', 'Either'];
export const FREQUENCIES = ['One session', 'Every two weeks', 'Monthly'];

// Seniority words say nothing about background, so they don't count as a shared role.
const GENERIC = new Set(['senior', 'junior', 'lead', 'associate', 'principal', 'staff', 'head', 'the', 'and']);
const words = (s = '') => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !GENERIC.has(w));

/**
 * Rank mentors for a request. Field match is required; then preferred mentor type (+2)
 * and overlap between the mentor's previous role and the requester's current role (+1 per shared word).
 */
export function matchMentors(mentors, form) {
  return mentors
    .filter((m) => !m.pending && (m.fields || []).includes(form.field))
    .map((m) => {
      let score = 10;
      const why = [`Mentors in ${form.field}`];
      if (form.mentorType && form.mentorType !== 'any' && m.type === form.mentorType) {
        score += 2;
        why.push(m.type === 'senior' ? 'Senior mentor, as you asked' : 'Made the switch recently, as you asked');
      }
      const shared = words(form.currentRole).filter((w) => words(m.previousRole).includes(w));
      if (shared.length) {
        score += shared.length;
        why.push(`Similar background: was a ${m.previousRole}`);
      }
      return { ...m, score, why };
    })
    .sort((a, b) => b.score - a.score || (b.rating || 0) - (a.rating || 0));
}

/** Readable summary of a request, shown to the mentor. */
export function requestSummary(f) {
  return [
    `Field: ${f.field}`,
    f.currentRole && `Current or last role: ${f.currentRole}`,
    f.level && `Stage: ${f.level}`,
    f.goal && `Goal: ${f.goal}`,
    f.format && `Prefers: ${f.format}${f.frequency ? `, ${f.frequency.toLowerCase()}` : ''}`,
    f.availability && `Availability: ${f.availability}`,
  ].filter(Boolean).join('\n');
}
