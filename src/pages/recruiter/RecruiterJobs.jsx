import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, useToast } from '../../components/ui.jsx';
import { useStore } from '../../lib/store.jsx';
import { timeAgo } from '../../lib/dates.js';
import { useRecruiter } from './common.jsx';

export default function RecruiterJobs() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const company = state.user.company;
  const blank = { title: '', location: '', remote: false, salary: '', tags: '', url: '' };
  const [f, setF] = useState(blank);
  const [touched, setTouched] = useState(false);
  const { cands } = useRecruiter();
  const mine = state.recruiterJobs.filter((j) => j.company === company).sort((a, b) => Number(a.closed || 0) - Number(b.closed || 0));
  const applicants = (title) => cands.filter((c) => c.role === title).length;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const post = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!f.title.trim() || !f.location.trim()) return;
    dispatch({ type: 'POST_JOB', job: { ...f, title: f.title.trim(), location: f.location.trim(), company, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean), url: f.url.trim() || 'https://example.com/jobs' } });
    toast('Posted. It appears in job seekers\u2019 Open jobs list, ranked by match.');
    setF(blank); setTouched(false);
  };

  return (
    <>
      <div className="page-head"><div><h1>Job posts</h1><p>Post a role to people actively searching. New posts appear first, labeled "Just posted".</p></div></div>
      <div className="grid grid-main">
        <div className="card">
          <div className="card-header"><h2>Your posts</h2><span className="chip">{mine.filter((j) => !j.closed).length} open</span></div>
          {mine.length === 0 ? <EmptyState icon="briefcase" title="No posts yet">Use the form to post your first role.</EmptyState> : (
            <div className="list">
              {mine.map((j) => (
                <div key={j.id} className={`list-item${j.closed ? ' is-closed' : ''}`}>
                  <div className="grow">
                    <strong>{j.title}</strong> {j.closed ? <span className="chip chip-outline">Closed</span> : <span className="chip">Open</span>}
                    <div className="small muted">{j.location}{j.remote ? ' · Remote' : ''}{j.salary ? ` · ${j.salary}` : ''} · posted {timeAgo(j.postedAt)}</div>
                  </div>
                  <a className="btn btn-sm btn-ghost" href="#/recruiter/candidates/list" title="Applicants"><Icon name="users" size={14} /> {applicants(j.title)}</a>
                  {j.closed
                    ? <button className="btn btn-sm btn-secondary" onClick={() => { dispatch({ type: 'REOPEN_JOB', id: j.id }); toast('Post reopened'); }}>Reopen</button>
                    : <button className="btn btn-sm btn-ghost" onClick={() => { dispatch({ type: 'CLOSE_JOB', id: j.id }); toast('Post closed. Remember to close the loop with its applicants.'); }}>Close</button>}
                </div>
              ))}
            </div>
          )}
        </div>
        <form className="card stack" onSubmit={post} noValidate>
          <h2>Post a job</h2>
          <div className="field"><label htmlFor="rj-title">Job title *</label><input id="rj-title" className="input" value={f.title} onChange={set('title')} aria-invalid={touched && !f.title.trim()} />{touched && !f.title.trim() && <span className="error-text">Enter a job title</span>}</div>
          <div className="field"><label htmlFor="rj-loc">Location *</label><input id="rj-loc" className="input" value={f.location} onChange={set('location')} placeholder="Tampa, FL" aria-invalid={touched && !f.location.trim()} />{touched && !f.location.trim() && <span className="error-text">Enter a location</span>}</div>
          <label className="checkbox"><input type="checkbox" checked={f.remote} onChange={set('remote')} /> Remote friendly</label>
          <div className="field"><label htmlFor="rj-sal">Salary range</label><input id="rj-sal" className="input" value={f.salary} onChange={set('salary')} placeholder="$90k–$110k" /></div>
          <div className="field"><label htmlFor="rj-tags">Skills (comma separated)</label><input id="rj-tags" className="input" value={f.tags} onChange={set('tags')} placeholder="SQL, Salesforce, Agile" /></div>
          <div className="field"><label htmlFor="rj-url">Application link</label><input id="rj-url" className="input" type="url" value={f.url} onChange={set('url')} placeholder="https://" /></div>
          <button className="btn btn-primary" type="submit"><Icon name="send" size={16} /> Post job</button>
        </form>
      </div>
    </>
  );
}
