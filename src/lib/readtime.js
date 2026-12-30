// Read time from the real word count (about 175 words a minute for careful reading), so labels never overstate.
export const WORDS_PER_MINUTE = 175;
export function readMinutes(text = '') {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
/** Length bands used by the Knowledge articles filter. */
export const LENGTHS = [
  { id: 'any', label: 'Any length', test: () => true },
  { id: 'quick', label: 'Quick reads (under 5 min)', test: (m) => m < 5 },
  { id: 'medium', label: '5–15 min', test: (m) => m >= 5 && m < 15 },
  { id: 'deep', label: 'Deep dives (15+ min)', test: (m) => m >= 15 },
];
