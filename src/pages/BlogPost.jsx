import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, Modal, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { renderArticle } from '../lib/markdown.jsx';
import { commentsFor } from '../lib/blog.js';
import { usePosts, formatPostDate, ReadingButtons, LikeButton } from './Blog.jsx';

function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return formatPostDate(iso);
}

export default function BlogPost({ slug }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const posts = usePosts(state);
  const [text, setText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const p = posts.find((x) => x.slug === slug);
  if (!p) return <div className="card"><EmptyState icon="pen" title="Post not found" action={<a className="btn btn-primary" href="#/app/blog">Back to the blog</a>} /></div>;

  const me = state.user.email.toLowerCase();
  const mine = p.authorEmail === me;
  const comments = commentsFor(p, state.blogComments);
  const more = posts.filter((x) => x.slug !== slug && x.topic === p.topic).concat(posts.filter((x) => x.slug !== slug && x.topic !== p.topic)).slice(0, 3);

  const comment = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'ADD_COMMENT', slug, text });
    setText('');
    toast('Comment posted');
  };

  return (
    <>
      <a href="#/app/blog" className="small row" style={{ gap: 4, textDecoration: 'none' }}><Icon name="chevronLeft" size={14} /> Blog</a>
      <div className="grid grid-main">
        <div className="stack">
          <article className="card article">
            <div className="row" style={{ gap: 6, marginBottom: 12 }}>
              <span className="chip">{p.topic}</span>
              <span className="blog-readtime"><Icon name="clock" size={12} /> {p.minutes} min read</span>
            </div>
            <h1 style={{ marginBottom: 12 }}>{p.title}</h1>
            <div className="row-between" style={{ gap: 12 }}>
              <div className="row small muted" style={{ gap: 10 }}>
                <Avatar name={p.author} src={mine ? state.user.photo : null} />
                <span>By <strong style={{ color: 'var(--forest)' }}>{p.author}</strong>{p.authorRole ? ` · ${p.authorRole}` : ''}<br />Published {formatPostDate(p.createdAt)}{p.updatedAt ? ` · edited ${formatPostDate(p.updatedAt)}` : ''}</span>
              </div>
              {mine && (
                <div className="row" style={{ gap: 6 }}>
                  <a className="btn btn-sm btn-secondary" href={`#/app/blog/${slug}/edit`}><Icon name="pen" size={14} /> Edit</a>
                  <button className="btn btn-sm btn-ghost" onClick={() => setDeleting(true)}><Icon name="trash" size={14} /> Delete</button>
                </div>
              )}
            </div>
            <hr className="divider" />
            {renderArticle(p.body)}
            <hr className="divider" />
            <div className="row-between" style={{ gap: 8 }}>
              <div className="row" style={{ gap: 4 }}>
                <LikeButton post={p} small={false} />
                <a className="btn btn-ghost" href="#comments"><Icon name="message" size={16} /> {comments.length}</a>
              </div>
              <ReadingButtons slug={slug} small={false} />
            </div>
          </article>

          <section className="card stack" id="comments" aria-labelledby="comments-title">
            <h2 id="comments-title">Comments ({comments.length})</h2>
            <form className="comment-form" onSubmit={comment}>
              <Avatar name={state.user.name} src={state.user.photo} />
              <div className="grow stack-sm">
                <label className="sr-only" htmlFor="comment">Add a comment</label>
                <textarea id="comment" className="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a thought or ask the author a question" />
                <div><button className="btn btn-sm btn-primary" type="submit" disabled={!text.trim()}>Post comment</button></div>
              </div>
            </form>
            {comments.length === 0 ? <p className="small muted">No comments yet. Start the conversation.</p> : (
              <ul className="comment-list">
                {comments.map((c) => (
                  <li key={c.id}>
                    <Avatar name={c.author} src={c.authorEmail === me ? state.user.photo : null} />
                    <div className="grow">
                      <div className="row-between" style={{ gap: 8 }}>
                        <span><strong>{c.author}</strong>{c.authorEmail === me && <span className="small muted"> (you)</span>} <span className="small muted">· {ago(c.at)}</span></span>
                        {c.authorEmail === me && <button className="btn btn-sm btn-ghost" onClick={() => dispatch({ type: 'DELETE_COMMENT', slug, id: c.id })}>Delete</button>}
                      </div>
                      <p style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>{c.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="stack" style={{ alignSelf: 'start' }}>
          <div className="card stack-sm">
            <h2>More from the blog</h2>
            {more.map((m) => (
              <a key={m.slug} href={`#/app/blog/${m.slug}`} className="more-post">
                <span>{m.title}</span>
                <span className="small muted">{m.author} · {m.minutes} min read</span>
              </a>
            ))}
          </div>
          <div className="card stack-sm">
            <h2>Share what you've learned</h2>
            <p className="small muted" style={{ margin: 0 }}>Your story could be exactly what another job seeker needs today.</p>
            <a className="btn btn-primary" href="#/app/blog/new"><Icon name="pen" size={16} /> Write a post</a>
          </div>
        </aside>
      </div>
      {deleting && (
        <Modal title="Delete this post?" onClose={() => setDeleting(false)} actions={<><button className="btn btn-ghost" onClick={() => setDeleting(false)}>Cancel</button><button className="btn btn-danger" onClick={() => { dispatch({ type: 'DELETE_POST', slug }); toast('Post deleted'); navigate('/app/blog'); }}>Delete post</button></>}>
          <p>"{p.title}" and its comments will be removed for everyone. This can't be undone.</p>
        </Modal>
      )}
    </>
  );
}
