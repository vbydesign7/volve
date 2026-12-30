import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { allMentors } from '../lib/mentors.js';
import { FIELDS, LEVELS, FORMATS, FREQUENCIES, matchMentors, requestSummary } from '../lib/mentorship.js';
import { timeAgo } from '../lib/dates.js';
import { etLabel, joinWindow, oneToOneRoom } from '../lib/mentoring.js';
import { convKey } from '../lib/recruiting.js';
import { Switch } from '../components/ui.jsx';

const STATE_LABEL = { matching: 'Finding your mentor', requested: 'Waiting for the mentor', accepted: 'Accepted', declined: 'Passed on' };

/** Mentorship: fill out a request form (which field, your goal, how you'd like to meet) and get matched with a mentor. */
export default function Mentors() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const mentors = allMentors(state);
  const blank = { field: '', currentRole: state.user.experience?.[0]?.title || '', level: '', goal: '', format: '1:1 video calls', frequency: 'Every two weeks', availability: '', mentorType: 'any', mentorId: 'auto' };
  const [f, setF] = useState(blank);
  const [touched, setTouched] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'field' ? { mentorId: 'auto' } : {}) });
  const matches = useMemo(() => (f.field ? matchMentors(mentors, f) : []), [f.field, f.mentorType, f.currentRole, mentors]);
  const mine = state.mentorRequests.filter((r) => r.seekerEmail === state.user.email.toLowerCase()).slice().reverse();

  const errors = { field: !f.field && 'Choose a field', goal: f.goal.trim().length < 15 && 'Tell your mentor a little more (at least 15 characters)', level: !f.level && 'Choose where you are' };
  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    const chosen = f.mentorId === 'auto' ? matches[0] : matches.find((m) => m.id === f.mentorId);
    const details = { field: f.field, currentRole: f.currentRole.trim(), level: f.level, goal: f.goal.trim(), format: f.format, frequency: f.frequency, availability: f.availability.trim(), mentorType: f.mentorType };
    dispatch({ type: 'REQUEST_MENTOR', mentorId: chosen?.id || null, message: requestSummary(details), details });
    toast(chosen ? `Request sent to ${chosen.name}` : `Request received. We'll find you a mentor in ${f.field}.`);
    setF(blank);
    setTouched(false);
  };
  const err = (k) => touched && errors[k] ? <span className="error-text">{errors[k]}</span> : null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mentorship</h1>
          <p>Tell us what you'd like help with and in which field. We'll match you with someone who has done it. You pay for time and advice, never referrals.</p>
        </div>
      </div>

      <div className="grid grid-main">
        <form className="card stack" onSubmit={submit} noValidate aria-labelledby="req-title">
          <div>
            <h2 id="req-title" style={{ marginBottom: 4 }}>Request mentorship</h2>
            <p className="small muted" style={{ margin: 0 }}>Takes about two minutes. Fields marked * are required.</p>
          </div>
          <div className="field">
            <label htmlFor="m-field">Which field do you want mentorship in? *</label>
            <select id="m-field" className="select" value={f.field} onChange={set('field')} aria-invalid={touched && Boolean(errors.field)}>
              <option value="">Choose a field</option>
              {FIELDS.map((x) => <option key={x}>{x}</option>)}
            </select>
            {err('field')}
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="m-role">Your current or last role</label>
              <input id="m-role" className="input" value={f.currentRole} onChange={set('currentRole')} placeholder="e.g. Billing Operations Analyst" />
            </div>
            <div className="field">
              <label htmlFor="m-level">Where are you now? *</label>
              <select id="m-level" className="select" value={f.level} onChange={set('level')} aria-invalid={touched && Boolean(errors.level)}>
                <option value="">Choose one</option>
                {LEVELS.map((x) => <option key={x}>{x}</option>)}
              </select>
              {err('level')}
            </div>
          </div>
          <div className="field">
            <label htmlFor="m-goal">What would you like help with? *</label>
            <textarea id="m-goal" className="textarea" rows={4} value={f.goal} onChange={set('goal')} placeholder="e.g. I want to move from billing operations into product management and need help turning my experience into a strong case study." aria-invalid={touched && Boolean(errors.goal)} />
            {err('goal')}
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="m-format">How would you like to meet?</label>
              <select id="m-format" className="select" value={f.format} onChange={set('format')}>{FORMATS.map((x) => <option key={x}>{x}</option>)}</select>
            </div>
            <div className="field">
              <label htmlFor="m-freq">How often?</label>
              <select id="m-freq" className="select" value={f.frequency} onChange={set('frequency')}>{FREQUENCIES.map((x) => <option key={x}>{x}</option>)}</select>
            </div>
          </div>
          <div className="grid grid-2">
            <div className="field">
              <label htmlFor="m-avail">Your availability</label>
              <input id="m-avail" className="input" value={f.availability} onChange={set('availability')} placeholder="e.g. Weekday evenings ET" />
            </div>
            <div className="field">
              <label htmlFor="m-type">Mentor preference</label>
              <select id="m-type" className="select" value={f.mentorType} onChange={set('mentorType')}>
                <option value="any">No preference</option>
                <option value="near-peer">Someone who switched recently</option>
                <option value="senior">A senior person in the field</option>
              </select>
            </div>
          </div>

          {f.field && (
            <fieldset className="stack-sm">
              <legend className="strong">Your mentor</legend>
              {matches.length === 0 ? (
                <p className="small muted" style={{ margin: 0 }}>No mentors in {f.field} yet. Send the request and we'll find one for you, usually within a few days.</p>
              ) : (
                <div className="mentor-pick">
                  <label className={`mentor-option${f.mentorId === 'auto' ? ' selected' : ''}`}>
                    <input type="radio" name="mentor" value="auto" checked={f.mentorId === 'auto'} onChange={set('mentorId')} />
                    <span className="feature-icon"><Icon name="sparkle" size={16} /></span>
                    <span><strong>Best match for me</strong><span className="small muted" style={{ display: 'block' }}>We'll send it to {matches[0].name}</span></span>
                  </label>
                  {matches.map((m) => (
                    <label key={m.id} className={`mentor-option${f.mentorId === m.id ? ' selected' : ''}`}>
                      <input type="radio" name="mentor" value={m.id} checked={f.mentorId === m.id} onChange={set('mentorId')} />
                      <Avatar name={m.name} />
                      <span className="grow"><strong>{m.name}</strong><span className="small muted" style={{ display: 'block' }}>{m.currentRole} · was {m.previousRole}</span><span className="small" style={{ display: 'block', color: 'var(--sage-700)' }}>{m.why.slice(1).join(' · ') || m.why[0]}</span></span>
                      {m.rating && <span className="small"><Icon name="star" size={12} /> {m.rating}</span>}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          )}

          <div><button className="btn btn-primary btn-lg" type="submit"><Icon name="send" size={16} /> Send request</button></div>
        </form>

        <aside className="stack">
          <div className="card stack-sm">
            <h2>My requests</h2>
            {mine.length === 0 ? (
              <EmptyState icon="users" title="No requests yet">Fill out the form and your request shows up here with its status.</EmptyState>
            ) : (
              <ul className="request-list">
                {mine.map((r) => {
                  const m = mentors.find((x) => x.id === r.mentorId);
                  return (
                    <li key={r.id}>
                      <div className="row-between" style={{ gap: 8 }}>
                        <strong>{r.details?.field || 'Mentorship'}</strong>
                        <span className={`chip${r.state === 'accepted' ? '' : ' chip-outline'}`}>{STATE_LABEL[r.state] || r.state}</span>
                      </div>
                      <span className="small muted">{m ? `With ${m.name}` : 'Matching in progress'} · sent {timeAgo(r.createdAt)}</span>
                      {r.state === 'accepted' && (() => {
                        const ms = state.mentorships[r.id];
                        const next = ms?.sessions.filter((x) => x.status === 'scheduled').sort((a, b) => new Date(a.at) - new Date(b.at))[0];
                        return (
                          <>
                            {r.reply && <span className="small">"{r.reply}"</span>}
                            {next ? (
                              <div className="row-between" style={{ gap: 8 }}>
                                <span className="small"><Icon name="calendar" size={12} /> {etLabel(next.at)} · {next.minutes} min</span>
                                <a className={`btn btn-sm ${joinWindow(next.at, next.minutes) === 'open' ? 'btn-primary' : 'btn-secondary'}`} href={`#/app/room/${encodeURIComponent(oneToOneRoom(r.id, next.id))}`}><Icon name="video" size={14} /> {joinWindow(next.at, next.minutes) === 'open' ? 'Join video' : 'Video room'}</a>
                              </div>
                            ) : <span className="small muted">{r.proposedTime || 'Your mentor will book the next session.'}</span>}
                            {m?.email && <a className="btn btn-sm btn-ghost" style={{ alignSelf: 'flex-start' }} href={`#/app/network?conv=${encodeURIComponent(convKey(state.user.email.toLowerCase(), m.email))}&to=${encodeURIComponent(m.email)}&name=${encodeURIComponent(m.name)}`}><Icon name="message" size={14} /> Message {m.name.split(' ')[0]}</a>}
                          </>
                        );
                      })()}
                      {r.state === 'declined' && <span className="small muted">{r.reply ? `"${r.reply}"` : `${m?.name?.split(' ')[0] || 'The mentor'} couldn't take this one.`} We're matching you with someone else.</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {mine.some((r) => r.state === 'accepted') && (
            <div className="card stack-sm">
              <Switch checked={Boolean(state.user.shareProgress)} onChange={(v) => { dispatch({ type: 'UPDATE_USER', fields: { shareProgress: v } }); toast(v ? 'Mentors can now see your progress' : 'Progress hidden from mentors'); }}
                label="Share my job-search progress" hint="Your mentors see counts of applications, interviews and offers. Never your notes or emails." />
            </div>
          )}
          <div className="card stack-sm">
            <h2>How it works</h2>
            <ol className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
              <li>Tell us the field and what you'd like help with.</li>
              <li>Pick a mentor or let us choose the best match.</li>
              <li>Your mentor accepts and books a time from their calendar.</li>
              <li>Meet in a volve. video room: join from this page.</li>
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
