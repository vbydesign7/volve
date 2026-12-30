import test from 'node:test';
import assert from 'node:assert/strict';
import { allPosts, commentsFor, slugify, excerptOf } from '../src/lib/blog.js';
import { reducer, seedDemo, setSampleBuilder, EMPTY, DEMO_EMAILS } from '../src/lib/state.js';
import seed from '../src/data/blog.json' with { type: 'json' };

setSampleBuilder(() => ({ applications: [], recruiters: [], emails: [], feedback: [] }));
const run = (s, ...a) => a.reduce(reducer, s);
const body = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');

test('posts carry author, created date and an estimated read time; newest first', () => {
  const posts = allPosts(seed, [{ slug: 'mine', title: 'Mine', author: 'Alex Rivera', topic: 'Job search', body, createdAt: new Date().toISOString() }]);
  assert.equal(posts[0].slug, 'mine');
  assert.equal(posts[0].minutes, 2);
  for (const p of posts) assert.ok(p.author && p.createdAt && p.minutes >= 1 && p.topic, p.slug);
});

test('slugs are unique and excerpts skip headings', () => {
  assert.equal(slugify('Hello, World!', ['hello-world']), 'hello-world-2');
  assert.equal(excerptOf('## Heading\n\nFirst real paragraph.'), 'First real paragraph.');
});

test('writing, liking, commenting and reading lists', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  s = run(s, { type: 'SAVE_POST', post: { slug: 'my-story', title: 'My story', topic: 'Career switch', body } });
  assert.equal(s.blogPosts[0].author, 'Alex Rivera');
  assert.ok(s.blogPosts[0].createdAt);
  s = run(s, { type: 'TOGGLE_LIKE', slug: 'layoff-to-offer' }, { type: 'ADD_COMMENT', slug: 'layoff-to-offer', text: 'Great post' }, { type: 'SET_READING', slug: 'why-ten-days', list: 'will' });
  const layoff = allPosts(seed, s.blogPosts, s.blogLikes).find((p) => p.slug === 'layoff-to-offer');
  assert.equal(layoff.likeCount, 57);
  assert.equal(commentsFor(layoff, s.blogComments).at(-1).text, 'Great post');
  s = run(s, { type: 'SET_READING', slug: 'why-ten-days', list: 'read' });
  assert.equal(s.readingList['why-ten-days'], 'read');
  s = run(s, { type: 'TOGGLE_LIKE', slug: 'layoff-to-offer' });
  assert.equal(s.blogLikes['layoff-to-offer'].length, 0, 'second tap unlikes');
});

test('posts and comments are shared, reading lists are personal, only authors edit', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker },
    { type: 'SAVE_POST', post: { slug: 'my-story', title: 'My story', topic: 'Career switch', body } },
    { type: 'SET_READING', slug: 'my-story', list: 'will' }, { type: 'LOG_OUT' },
    { type: 'SIGN_UP', role: 'seeker', name: 'Sam Lee', email: 'sam@example.com', withSample: false, pwHash: 'x' });
  assert.equal(s.blogPosts.length, 1, 'Sam sees Alex\'s post');
  assert.deepEqual(s.readingList, {}, 'but not Alex\'s reading list');
  s = run(s, { type: 'SAVE_POST', post: { slug: 'my-story', title: 'Hacked' } }, { type: 'DELETE_POST', slug: 'my-story' });
  assert.equal(s.blogPosts[0].title, 'My story', 'Sam cannot edit or delete it');
});
