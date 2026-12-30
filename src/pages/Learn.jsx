import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { EmptyState } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { summarize, isFollowUpDue } from '../lib/rules.js';
import { readMinutes, LENGTHS } from '../lib/readtime.js';
import raw from '../data/articles.json';

export const articles = raw.map((a) => ({ ...a, minutes: readMinutes(a.body) }));
const TOPICS = ['All topics', ...Array.from(new Set(articles.map((a) => a.category))).sort()];
const SORTS = { recommended: 'Recommended', short: 'Shortest first', long: 'Longest first', az: 'A–Z' };

/** Suggest articles that fit where the user's search is right now. */
function recommended(user, apps) {
  const s = summarize(apps);
  const picks = [];
  if (/product/i.test(user.targetRole || '')) picks.push('break-into-product-management');
  if (/engineer|developer/i.test(user.targetRole || '')) picks.push('break-into-software-engineering');
  if (apps.some((a) => isFollowUpDue(a))) picks.push('follow-up-after-applying');
  if (s.interviews > 0) picks.push('star-stories', 'explain-a-layoff');
  if (s.offers > 0) picks.push('negotiate-your-offer');
  if (!apps.length) picks.push('track-your-search');
  picks.push('leverage-ai-job-search');
  return [...new Set(picks)].slice(0, 3).map((slug) => articles.find((a) => a.slug === slug)).filter(Boolean);
}

/** Knowledge articles: a list with the title on the left and read time on the right, plus filters. */
export default function Learn() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('All topics');
  const [length, setLength] = useState('any');
  const [sort, setSort] = useState('recommended');
  const recs = recommended(state.user, state.applications);
  const band = LENGTHS.find((l) => l.id === length);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    const out = articles
      .filter((a) => topic === 'All topics' || a.category === topic)
      .filter((a) => band.test(a.minutes))
      .filter((a) => !n || `${a.title} ${a.summary} ${a.category} ${a.body}`.toLowerCase().includes(n));
    if (sort === 'short') out.sort((a, b) => a.minutes - b.minutes);
    if (sort === 'long') out.sort((a, b) => b.minutes - a.minutes);
    if (sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title));
    return out;
  }, [q, topic, length, sort]);
  const filtered = topic !== 'All topics' || length !== 'any' || q.trim();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Knowledge articles</h1>
          <p>Practical guides for every stage of your search and career. {articles.length} articles.</p>
        </div>
      </div>

      {recs.length > 0 && (
        <div className="banner ai">
          <span className="banner-icon"><Icon name="sparkle" size={16} /></span>
          <div className="grow stack-sm" style={{ gap: 6 }}>
            <span className="ai-label">Recommended for you</span>
            <div className="row" style={{ gap: 8 }}>
              {recs.map((a) => <a key={a.slug} className="btn btn-sm btn-secondary" href={`#/app/learn/${a.slug}`}>{a.title} · {a.minutes} min</a>)}
            </div>
          </div>
        </div>
      )}

      <div className="card card-tight toolbar" role="search">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="kb-q">Search articles</label>
          <input id="kb-q" className="input" placeholder="Search: product management, AI, interview…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="kb-topic">Filter by topic</label>
        <select id="kb-topic" className="select" style={{ width: 180 }} value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <label className="sr-only" htmlFor="kb-len">Filter by read time</label>
        <select id="kb-len" className="select" style={{ width: 210 }} value={length} onChange={(e) => setLength(e.target.value)}>
          {LENGTHS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        <label className="sr-only" htmlFor="kb-sort">Sort</label>
        <select id="kb-sort" className="select" style={{ width: 160 }} value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {filtered && <button className="btn btn-sm btn-ghost" onClick={() => { setQ(''); setTopic('All topics'); setLength('any'); }}>Clear filters</button>}
      </div>

      {list.length === 0 ? (
        <div className="card"><EmptyState icon="book" title="No articles match">Try another topic, read time or word.</EmptyState></div>
      ) : (
        <div className="stack" aria-label={`${list.length} articles`}>
          {list.map((a) => (
            <a key={a.slug} className="card kb-row" href={`#/app/learn/${a.slug}`}>
              <div className="grow stack-sm" style={{ minWidth: 0, gap: 4 }}>
                <span className="small" style={{ color: 'var(--sage-700)', fontWeight: 600 }}>{a.category}</span>
                <h3 style={{ margin: 0 }}>{a.title}</h3>
                <p className="small muted" style={{ margin: 0 }}>{a.summary}</p>
              </div>
              <div className="read-time" aria-label={`${a.minutes} minute read`}>
                <strong className="num">{a.minutes}</strong>
                <span>min read</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </>
  );
}
