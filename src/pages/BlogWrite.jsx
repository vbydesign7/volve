import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { renderArticle } from '../lib/markdown.jsx';
import { readMinutes } from '../lib/readtime.js';
import { slugify, excerptOf, WRITABLE_TOPICS } from '../lib/blog.js';
import { usePosts } from './Blog.jsx';

/** Write or edit a blog post on a job-search topic. Simple formatting: blank line = new paragraph, "## " heading, "- " bullet. */
export default function BlogWrite({ slug }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const posts = usePosts(state);
  const editing = slug ? state.blogPosts.find((p) => p.slug === slug && p.authorEmail === state.user.email.toLowerCase()) : null;
  const [f, setF] = useState({ title: editing?.title || '', topic: editing?.topic || '', body: editing?.body || '' });
  const [preview, setPreview] = useState(false);
  const [touched, setTouched] = useState(false);

  if (slug && !editing) return <div className="card"><EmptyState icon="pen" title="You can only edit your own posts" action={<a className="btn btn-primary" href="#/app/blog">Back to the blog</a>} /></div>;

  const words = f.body.trim().split(/\s+/).filter(Boolean).length;
  const errors = {
    title: f.title.trim().length < 8 && 'Give your post a title (at least 8 characters)',
    topic: !f.topic && 'Choose the job topic it covers',
    body: words < 50 && `Write at least 50 words (${words} so far)`,
  };
  const save = (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return setPreview(false);
    const newSlug = editing ? editing.slug : slugify(f.title, posts.map((p) => p.slug));
    dispatch({ type: 'SAVE_POST', post: { slug: newSlug, title: f.title.trim(), topic: f.topic, body: f.body.trim(), excerpt: excerptOf(f.body) } });
    toast(editing ? 'Post updated' : 'Post published');
    navigate(`/app/blog/${newSlug}`);
  };
  const err = (k) => (touched && errors[k] ? <span className="error-text">{errors[k]}</span> : null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <a href={editing ? `#/app/blog/${slug}` : '#/app/blog'} className="small row" style={{ gap: 4, textDecoration: 'none' }}><Icon name="chevronLeft" size={14} /> {editing ? 'Back to post' : 'Blog'}</a>
      <div className="page-head">
        <div>
          <h1>{editing ? 'Edit your post' : 'Write a post'}</h1>
          <p>Share advice or a story about a job topic. Your name and today's date appear with the title.</p>
        </div>
      </div>
      <div className="grid grid-main">
        <form className="card stack" onSubmit={save} noValidate>
          <div className="segmented" role="tablist" aria-label="Editor mode" style={{ alignSelf: 'flex-start' }}>
            <button type="button" role="tab" aria-selected={!preview} aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
            <button type="button" role="tab" aria-selected={preview} aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
          </div>
          {preview ? (
            <div className="article" style={{ minHeight: 300 }}>
              <span className="chip">{f.topic || 'No topic yet'}</span>
              <h1 style={{ margin: '12px 0' }}>{f.title || 'Untitled post'}</h1>
              <p className="small muted">By {state.user.name} · {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · {readMinutes(f.body)} min read</p>
              <hr className="divider" />
              {f.body.trim() ? renderArticle(f.body) : <p className="muted">Nothing to preview yet.</p>}
            </div>
          ) : (
            <>
              <div className="field">
                <label htmlFor="bw-title">Title *</label>
                <input id="bw-title" className="input" value={f.title} onChange={set('title')} placeholder="e.g. What I learned from 30 informational interviews" aria-invalid={touched && Boolean(errors.title)} />
                {err('title')}
              </div>
              <div className="field">
                <label htmlFor="bw-topic">Job topic *</label>
                <select id="bw-topic" className="select" value={f.topic} onChange={set('topic')} aria-invalid={touched && Boolean(errors.topic)}>
                  <option value="">Choose a topic</option>
                  {WRITABLE_TOPICS.map((t) => <option key={t}>{t}</option>)}
                </select>
                {err('topic')}
              </div>
              <div className="field">
                <label htmlFor="bw-body">Your post *</label>
                <textarea id="bw-body" className="textarea" rows={16} value={f.body} onChange={set('body')} aria-invalid={touched && Boolean(errors.body)} aria-describedby="bw-hint"
                  placeholder={'Start with the point of your post.\n\n## A heading\n\n- A bullet point\n- Another one'} />
                <span id="bw-hint" className="hint">Blank line = new paragraph · "## " starts a heading · "- " starts a bullet · {words} words · about {readMinutes(f.body)} min read</span>
                {err('body')}
              </div>
            </>
          )}
          <div className="row">
            <button className="btn btn-primary" type="submit"><Icon name="send" size={16} /> {editing ? 'Save changes' : 'Publish post'}</button>
            <a className="btn btn-ghost" href={editing ? `#/app/blog/${slug}` : '#/app/blog'}>Cancel</a>
          </div>
        </form>
        <aside className="card stack-sm" style={{ alignSelf: 'start' }}>
          <h2>Tips for a great post</h2>
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Lead with the lesson, then tell the story.</li>
            <li>Be specific: what you tried, what happened, what you'd do again.</li>
            <li>Keep names of employers and people private unless you have permission.</li>
            <li>Short paragraphs and a few headings make it easy to read on a phone.</li>
          </ul>
        </aside>
      </div>
    </>
  );
}
