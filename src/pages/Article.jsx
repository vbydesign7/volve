import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { renderArticle } from '../lib/markdown.jsx';
import { articles } from './Learn.jsx';

const PRACTICE = {
  'Career switching': [['#/app/sessions', 'Join a group session'], ['#/app/mentors', 'Find a mentor']],
  'Career growth': [['#/app/sessions', 'Join a group session'], ['#/app/mentors', 'Talk to a mentor']],
  Networking: [['#/app/network', 'Open your network'], ['#/app/sessions', 'Join a group session']],
  Interviews: [['#/app/companion', 'Practise with the AI companion']],
  'AI & tools': [['#/app/companion', 'Try the AI companion']],
  'Follow-ups': [['#/app/follow-ups', 'See follow-ups due']],
  Applying: [['#/app/tracker', 'Open jobs in your Job tracker']],
  'Using volve.': [['#/app/tracker', 'Open your Job tracker']],
  default: [['#/app/companion', 'Talk it through with the AI companion']],
};

export default function Article({ slug }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [voted, setVoted] = useState(null);
  const a = articles.find((x) => x.slug === slug);
  if (!a) {
    return <div className="card"><EmptyState icon="book" title="Article not found" action={<a className="btn btn-primary" href="#/app/learn">Back to the knowledge base</a>} /></div>;
  }
  const related = articles.filter((x) => x.category === a.category && x.slug !== a.slug).slice(0, 2);
  const vote = (helpful) => {
    setVoted(helpful);
    dispatch({ type: 'ADD_FEEDBACK', feedback: { screen: `Article: ${a.title}`, rating: helpful ? 5 : 2, comment: helpful ? 'Article was helpful' : 'Article was not helpful' } });
    toast('Thanks for the feedback');
  };
  return (
    <>
      <a href="#/app/learn" className="small row" style={{ gap: 4, textDecoration: 'none' }}><Icon name="chevronLeft" size={14} /> Knowledge articles</a>
      <div className="grid grid-main">
        <article className="card article">
          <div className="row" style={{ gap: 8, marginBottom: 12 }}>
            <span className="chip">{a.category}</span>
            <span className="small muted">{a.minutes} min read</span>
          </div>
          <h1 style={{ marginBottom: 12 }}>{a.title}</h1>
          <p className="muted" style={{ fontSize: 17 }}>{a.summary}</p>
          <hr className="divider" />
          {renderArticle(a.body)}
          <hr className="divider" />
          <div className="row">
            <span className="small">Was this helpful?</span>
            <button className="btn btn-sm btn-secondary" aria-pressed={voted === true} onClick={() => vote(true)} disabled={voted !== null}>Yes</button>
            <button className="btn btn-sm btn-ghost" aria-pressed={voted === false} onClick={() => vote(false)} disabled={voted !== null}>No</button>
          </div>
        </article>
        <aside className="stack">
          <div className="card stack-sm">
            <h2>Put it into practice</h2>
            {(PRACTICE[a.category] || PRACTICE.default).map(([href, label], i) => (
              <a key={href} className={`btn ${i === 0 ? 'btn-primary' : 'btn-secondary'}`} href={href}>{label}</a>
            ))}
          </div>
          {related.length > 0 && (
            <div className="card stack-sm">
              <h2>Related</h2>
              {related.map((r) => <a key={r.slug} href={`#/app/learn/${r.slug}`}>{r.title}</a>)}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
