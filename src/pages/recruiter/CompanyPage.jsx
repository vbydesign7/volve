import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useToast } from '../../components/ui.jsx';
import { BADGE_THRESHOLD } from '../../lib/recruiting.js';
import { useRecruiter } from './common.jsx';

const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** Company page (LinkedIn-style): about, benefits, hiring steps with typical timelines, open roles and the Responsive Employer badge. */
export default function CompanyPage() {
  const { dispatch, company, profile, jobs, metrics } = useRecruiter();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState(null);
  const open = jobs.filter((j) => !j.closed);
  const badge = metrics.responsiveRate >= BADGE_THRESHOLD;

  const start = () => {
    setF({ tagline: profile.tagline || '', about: profile.about || '', industry: profile.industry || '', size: profile.size || '', location: profile.location || '', website: profile.website || '', benefits: (profile.benefits || []).join('\n'), process: (profile.process || []).map((p) => `${p.stage} | ${p.typical}`).join('\n') });
    setEditing(true);
  };
  const save = (e) => {
    e.preventDefault();
    dispatch({ type: 'UPDATE_COMPANY', company, fields: {
      tagline: f.tagline.trim(), about: f.about.trim(), industry: f.industry.trim(), size: f.size.trim(), location: f.location.trim(), website: f.website.trim(),
      benefits: f.benefits.split('\n').map((x) => x.trim()).filter(Boolean),
      process: f.process.split('\n').map((x) => x.split('|').map((y) => y.trim())).filter(([s]) => s).map(([stage, typical]) => ({ stage, typical: typical || '' })),
    } });
    setEditing(false);
    toast('Company page saved');
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <div className="page-head">
        <div><h1>Company page</h1><p>What candidates see about {company}: who you are, how you hire and how quickly you reply.</p></div>
        {!editing && <button className="btn btn-secondary" onClick={start}><Icon name="pen" size={16} /> Edit page</button>}
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="profile-cover" aria-hidden="true" />
        <div className="profile-head">
          <div className="company-logo" aria-hidden="true">{initials(company)}</div>
          {badge && <span className="badge-responsive"><Icon name="shield" size={14} /> Responsive Employer · {metrics.responsiveRate}% updated within 14 days</span>}
        </div>
        {editing ? (
          <form className="profile-body stack" onSubmit={save}>
            <div className="field"><label htmlFor="co-tag">Tagline</label><input id="co-tag" className="input" value={f.tagline} onChange={set('tagline')} /></div>
            <div className="field"><label htmlFor="co-about">About</label><textarea id="co-about" className="textarea" rows={4} value={f.about} onChange={set('about')} /></div>
            <div className="grid grid-2">
              <div className="field"><label htmlFor="co-ind">Industry</label><input id="co-ind" className="input" value={f.industry} onChange={set('industry')} /></div>
              <div className="field"><label htmlFor="co-size">Company size</label><input id="co-size" className="input" value={f.size} onChange={set('size')} /></div>
              <div className="field"><label htmlFor="co-loc">Headquarters</label><input id="co-loc" className="input" value={f.location} onChange={set('location')} /></div>
              <div className="field"><label htmlFor="co-web">Website</label><input id="co-web" className="input" value={f.website} onChange={set('website')} /></div>
            </div>
            <div className="field"><label htmlFor="co-ben">Benefits (one per line)</label><textarea id="co-ben" className="textarea" rows={5} value={f.benefits} onChange={set('benefits')} /></div>
            <div className="field"><label htmlFor="co-proc">Hiring steps (one per line: Step | Typical timeline)</label><textarea id="co-proc" className="textarea" rows={5} value={f.process} onChange={set('process')} /></div>
            <div className="row"><button className="btn btn-primary" type="submit">Save page</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button></div>
          </form>
        ) : (
          <div className="profile-body stack">
            <div>
              <h2 className="profile-name">{company}</h2>
              {profile.tagline && <p style={{ margin: '2px 0' }}>{profile.tagline}</p>}
              <p className="small muted" style={{ margin: 0 }}>{[profile.industry, profile.size, profile.location].filter(Boolean).join(' · ')}{profile.website ? <> · <a href={profile.website} target="_blank" rel="noreferrer">Website</a></> : null}</p>
            </div>
            {profile.about && <section><h3>About</h3><p className="muted" style={{ margin: 0 }}>{profile.about}</p></section>}
            {profile.process?.length > 0 && (
              <section>
                <h3>How we hire</h3>
                <ol className="hire-steps">
                  {profile.process.map((p, i) => <li key={i}><span className="hire-num">{i + 1}</span><div><strong>{p.stage}</strong><div className="small muted">{p.typical}</div></div></li>)}
                </ol>
              </section>
            )}
            {profile.benefits?.length > 0 && <section><h3>Benefits</h3><div className="row" style={{ gap: 6 }}>{profile.benefits.map((b) => <span key={b} className="chip chip-outline">{b}</span>)}</div></section>}
            <section>
              <h3>Open roles ({open.length})</h3>
              <ul className="profile-list">
                {open.map((j) => <li key={j.id}><span className="profile-list-icon"><Icon name="briefcase" size={16} /></span><div><strong>{j.title}</strong><div className="small muted">{j.location}{j.salary ? ` · ${j.salary}` : ''}</div></div></li>)}
              </ul>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
