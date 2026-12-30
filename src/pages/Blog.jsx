import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { allPosts, commentsFor, TOPICS } from '../lib/blog.js';
import seed from '../data/blog.json';

export const formatPostDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const usePosts = (state) => useMemo(() => allPosts(seed, state.blogPosts, state.blogLikes), [state.blogPosts, state.blogLikes]);

const TABS = [
  { id: 'all', label: 'All posts' },
  { id: 'will', label: 'Will read' },
  { id: 'read', label: 'Read' },
  { id: 'mine', label: 'My posts' },
];

/** Save-for-later controls used on the list and on a post: Will read / Read toggles. */
export function ReadingButtons({ slug, small = true }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const cur = (state.readingList || {})[slug];
  const set = (list) => {
    const next = cur === list ? null : list;
    dispatch({ type: 'SET_READING', slug, list: next });
    toast(next === 'will' ? 'Saved to Will read' : next === 'read' ? 'Moved to Read' : 'Removed from your lists');
  };
  const cls = small ? 'btn btn-sm' : 'btn';
  return (
    <div className="row" style={{ gap: 6 }} role="group" aria-label="Reading list">
      <button className={`${cls} ${cur === 'will' ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={cur === 'will'} onClick={() => set('will')}><Icon name="bookmark" size={14} /> Will read</button>
      <button className={`${cls} ${cur === 'read' ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={cur === 'read'} onClick={() => set('read')}><Icon name="check" size={14} /> Read</button>
    </div>
  );
}

export function LikeButton({ post, small = true }) {
  const { state, dispatch } = useStore();
  const liked = (state.blogLikes[post.slug] || []).includes(state.user.email.toLowerCase());
  return (
    <button className={`btn ${small ? 'btn-sm' : ''} btn-ghost like-btn${liked ? ' liked' : ''}`} aria-pressed={liked} aria-label={`${liked ? 'Unlike' : 'Like'} (${post.likeCount} likes)`} onClick={() => dispatch({ type: 'TOGGLE_LIKE', slug: post.slug })}>
      <Icon name="heart" size={16} /> <span className="num">{post.likeCount}</span>
    </button>
  );
}

/** Blog: community posts with author, date and estimated read time; likes, comments and Will read / Read lists. */
export default function Blog() {
  const { state } = useStore();
  const posts = usePosts(state);
  const [tab, setTab] = useState('all');
  const [topic, setTopic] = useState('All topics');
  const [q, setQ] = useState('');
  const reading = state.readingList || {};
  const me = state.user.email.toLowerCase();

  const counts = {
    all: posts.length,
    will: posts.filter((p) => reading[p.slug] === 'will').length,
    read: posts.filter((p) => reading[p.slug] === 'read').length,
    mine: posts.filter((p) => p.authorEmail === me).length,
  };
  const list = posts
    .filter((p) => tab === 'all' || (tab === 'mine' ? p.authorEmail === me : reading[p.slug] === tab))
    .filter((p) => topic === 'All topics' || p.topic === topic)
    .filter((p) => !q.trim() || `${p.title} ${p.author} ${p.topic} ${p.body}`.toLowerCase().includes(q.trim().toLowerCase()));

  const empty = {
    all: ['No posts match', 'Try another topic or search.'],
    will: ['Nothing saved yet', 'Tap "Will read" on any post to save it for later.'],
    read: ['Nothing marked as read', 'Tap "Read" on a post once you have read it.'],
    mine: ["You haven't written a post yet", 'Share what you have learned in your search. Other job seekers will thank you.'],
  }[tab];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Blog</h1>
          <p>Stories and advice from people in the job search, written by members and the volve. team.</p>
        </div>
        <a className="btn btn-primary" href="#/app/blog/new"><Icon name="pen" size={16} /> Write a post</a>
      </div>

      <div className="segmented tracker-tabs" role="tablist" aria-label="Blog lists">
        {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label} ({counts[t.id]})</button>)}
      </div>

      <div className="card card-tight toolbar" role="search">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="blog-q">Search posts</label>
          <input id="blog-q" className="input" placeholder="Title, author or topic" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="blog-topic">Filter by topic</label>
        <select id="blog-topic" className="select" style={{ width: 200 }} value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option>All topics</option>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="card">
          <EmptyState icon={tab === 'mine' ? 'pen' : 'bookmark'} title={empty[0]} action={tab === 'mine' ? <a className="btn btn-primary" href="#/app/blog/new">Write your first post</a> : null}>{empty[1]}</EmptyState>
        </div>
      ) : (
        <div className="stack">
          {list.map((p) => {
            const comments = commentsFor(p, state.blogComments).length;
            return (
              <article key={p.slug} className="card blog-row">
                <div className="blog-row-top">
                  <a className="blog-title" href={`#/app/blog/${p.slug}`}><h3>{p.title}</h3></a>
                  <span className="blog-readtime" aria-label={`Estimated ${p.minutes} minute read`}><Icon name="clock" size={12} /> {p.minutes} min read</span>
                </div>
                <div className="row small muted" style={{ gap: 8 }}>
                  <Avatar name={p.author} size={24} />
                  <span>By <strong style={{ color: 'var(--forest)' }}>{p.author}</strong> · {formatPostDate(p.createdAt)}</span>
                  <span className="chip chip-outline">{p.topic}</span>
                  {p.authorEmail === me && <span className="chip">Your post</span>}
                </div>
                <p className="small muted" style={{ margin: 0 }}>{p.excerpt}</p>
                <div className="row-between" style={{ gap: 8 }}>
                  <div className="row" style={{ gap: 4 }}>
                    <LikeButton post={p} />
                    <button className="btn btn-sm btn-ghost" onClick={() => navigate(`/app/blog/${p.slug}`)} aria-label={`${comments} comments`}><Icon name="message" size={16} /> <span className="num">{comments}</span></button>
                  </div>
                  <ReadingButtons slug={p.slug} />
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="small muted">Sample posts by fictional people sit alongside posts written by members. Read times are estimated from word count.</p>
    </>
  );
}
