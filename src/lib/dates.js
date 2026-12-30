// Small date helpers for display. All stored dates are ISO strings.

export function daysAgoIso(n, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export function hoursAgoIso(n, now = new Date()) {
  return new Date(now.getTime() - n * 3600 * 1000).toISOString();
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShort(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function timeAgo(iso, now = new Date()) {
  if (!iso) return '';
  const diff = Math.max(0, now - new Date(iso));
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  const m = Math.floor(d / 30);
  return `${m} month${m === 1 ? '' : 's'} ago`;
}

export function hoursSince(iso, now = new Date()) {
  return (now - new Date(iso)) / 3600000;
}
