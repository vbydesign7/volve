import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, useToast } from '../../components/ui.jsx';
import { useStore } from '../../lib/store.jsx';
import { allMentors } from '../../lib/mentors.js';
import { FIELDS } from '../../lib/mentorship.js';

export default function MentorProfile() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const me = allMentors(state).find((m) => m.id === state.user.mentorId) || {};
  const [f, setF] = useState({
    currentRole: me.currentRole || '', previousRole: me.previousRole || '', industry: me.industry || '',
    type: me.type || 'near-peer', bio: me.bio || '', availability: me.availability || 'Weekday evenings (ET)', fields: me.fields || [],
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = (e) => {
    e.preventDefault();
    dispatch({ type: 'UPDATE_MENTOR_PROFILE', mentorId: state.user.mentorId, fields: f });
    toast('Profile saved. Job seekers see the update right away.');
  };
  return (
    <>
      <div className="page-head"><div><h1>My mentor profile</h1><p>This is what job seekers see on the Mentors page.</p></div></div>
      <div className="grid grid-main">
        <form className="card stack" onSubmit={save}>
          <div className="grid grid-2">
            <div className="field"><label htmlFor="mp-cur">Current role</label><input id="mp-cur" className="input" value={f.currentRole} onChange={set('currentRole')} /></div>
            <div className="field"><label htmlFor="mp-prev">Role you switched from</label><input id="mp-prev" className="input" value={f.previousRole} onChange={set('previousRole')} /></div>
            <div className="field"><label htmlFor="mp-ind">Industry</label><input id="mp-ind" className="input" value={f.industry} onChange={set('industry')} /></div>
            <div className="field"><label htmlFor="mp-type">Mentor type</label>
              <select id="mp-type" className="select" value={f.type} onChange={set('type')}>
                <option value="near-peer">Near-peer (switched 1–3 years ago)</option>
                <option value="senior">Senior (5+ years in the role)</option>
              </select>
            </div>
          </div>
          <fieldset className="stack-sm">
            <legend className="strong">Fields you mentor in</legend>
            <p className="hint" style={{ margin: 0 }}>Job seekers who pick one of these in the mentorship form are matched with you.</p>
            <div className="field-checks">
              {FIELDS.map((x) => (
                <label key={x} className={`check-chip${f.fields.includes(x) ? ' on' : ''}`}>
                  <input type="checkbox" checked={f.fields.includes(x)} onChange={() => setF({ ...f, fields: f.fields.includes(x) ? f.fields.filter((y) => y !== x) : [...f.fields, x] })} /> {x}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field"><label htmlFor="mp-av">Availability summary</label><input id="mp-av" className="input" value={f.availability} onChange={set('availability')} /><span className="hint">Bookable hours are set on your <a href="#/mentor/calendar">Calendar</a>.</span></div>
          <div className="field"><label htmlFor="mp-bio">How you made the switch</label><textarea id="mp-bio" className="textarea" value={f.bio} onChange={set('bio')} /></div>
          <p className="hint">Members pay for your time and advice, never for referrals. Refer only through your employer's normal program.</p>
          <div><button className="btn btn-primary" type="submit">Save profile</button></div>
        </form>
        <div className="card stack-sm">
          <span className="ai-label"><Icon name="user" size={12} /> Preview</span>
          <div className="row"><Avatar name={state.user.name} large /><div><h3>{state.user.name}</h3><span className="small muted">{f.currentRole}</span></div></div>
          <div className="row" style={{ gap: 6 }}><span className="chip">{f.type === 'senior' ? 'Senior mentor' : 'Near-peer'}</span>{f.industry && <span className="chip chip-outline">{f.industry}</span>}</div>
          {f.previousRole && <p className="small"><span className="muted">Switched from:</span> {f.previousRole}</p>}
          <p className="small muted">{f.bio}</p>
          {f.fields.length > 0 && <div className="row" style={{ gap: 6 }}>{f.fields.map((x) => <span key={x} className="chip chip-outline">{x}</span>)}</div>}
          <p className="small"><Icon name="clock" size={12} /> {f.availability}</p>
        </div>
      </div>
    </>
  );
}
