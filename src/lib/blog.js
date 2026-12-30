// Blog: seed posts plus posts written by members, comments, likes and reading lists. Pure and unit-tested.
import { readMinutes } from './readtime.js';

export const TOPICS = ['Career switch', 'Job search', 'Interviews', 'Résumés & applications', 'Networking', 'Career growth', 'Workplace', 'Product updates'];
/** Topics members can write about ("Product updates" is for the volve. team). */
export const WRITABLE_TOPICS = TOPICS.filter((t) => t !== 'Product updates');

export function slugify(title, taken = []) {
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
  let slug = base;
  for (let i = 2; taken.includes(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function excerptOf(body = '', max = 180) {
  const first = body.split(/\n\s*\n/).find((b) => b.trim() && !b.startsWith('## ') && !b.startsWith('- ')) || '';
  const t = first.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** One list of posts, newest first, each with its author, created date, read time and like count. */
export function allPosts(seed, member = [], likes = {}, now = Date.now()) {
  const fromSeed = seed.map((p) => ({ ...p, createdAt: new Date(now - p.daysAgo * 864e5).toISOString(), source: 'seed' }));
  const fromMembers = member.map((p) => ({ ...p, likes: 0, comments: [], source: 'member', excerpt: p.excerpt || excerptOf(p.body) }));
  return [...fromMembers, ...fromSeed]
    .map((p) => ({ ...p, minutes: readMinutes(p.body), likeCount: (p.likes || 0) + (likes[p.slug] || []).length }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/** Seed comments (relative dates) followed by members' comments, oldest first. */
export function commentsFor(post, shared = {}, now = Date.now()) {
  const seedC = (post.comments || []).map((c, i) => ({ id: `seed-${post.slug}-${i}`, author: c.author, text: c.text, at: new Date(now - c.daysAgo * 864e5).toISOString() }));
  return [...seedC, ...(shared[post.slug] || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
}
