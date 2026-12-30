import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Avatar, useToast } from './ui.jsx';

/** Shrink an uploaded photo to a 256 px square JPEG so it fits comfortably in browser storage. */
function toSquareDataUrl(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/** LinkedIn-style profile card. Read-only for other people; editable (photo + every section) for your own. */
export default function Profile({ person, editable = false, onSave, onMessage }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState(null);

  const startEdit = () => {
    setF({
      name: person.name || '', headline: person.headline || '', location: person.location || '', about: person.about || '',
      skills: (person.skills || []).join(', '), openTo: (person.openTo || []).join(', '),
      experience: (person.experience || []).map((e) => ({ ...e })), education: (person.education || []).map((e) => ({ ...e })),
    });
    setEditing(true);
  };
  const save = (e) => {
    e.preventDefault();
    const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
    onSave({
      name: f.name.trim() || person.name, headline: f.headline.trim(), location: f.location.trim(), about: f.about.trim(),
      skills: list(f.skills), openTo: list(f.openTo),
      experience: f.experience.filter((x) => x.title.trim() || x.company.trim()),
      education: f.education.filter((x) => x.school.trim()),
    });
    setEditing(false);
    toast('Profile saved');
  };
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Choose an image file (JPG or PNG)');
    try {
      onSave({ photo: await toSquareDataUrl(file) });
      toast('Display picture updated');
    } catch {
      toast("That image couldn't be read. Try another one.");
    }
  };
  const setRow = (key, i, field) => (e) => setF({ ...f, [key]: f[key].map((r, j) => (j === i ? { ...r, [field]: e.target.value } : r)) });

  return (
    <div className="profile">
      <div className="profile-cover" aria-hidden="true" />
      <div className="profile-head">
        <div className="profile-photo">
          <Avatar name={person.name} src={person.photo} size={112} />
          {editable && (
            <>
              <button type="button" className="photo-btn" onClick={() => fileRef.current?.click()} aria-label="Change display picture"><Icon name="pen" size={14} /></button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
            </>
          )}
        </div>
        <div className="row" style={{ gap: 8, marginLeft: 'auto', alignSelf: 'flex-end' }}>
          {editable && person.photo && !editing && <button className="btn btn-sm btn-ghost" onClick={() => onSave({ photo: null })}>Remove photo</button>}
          {editable && !editing && <button className="btn btn-sm btn-secondary" onClick={startEdit}><Icon name="pen" size={14} /> Edit profile</button>}
          {onMessage && <button className="btn btn-sm btn-primary" onClick={onMessage}><Icon name="message" size={14} /> Message</button>}
        </div>
      </div>

      {editing ? (
        <form className="stack profile-body" onSubmit={save}>
          <div className="grid grid-2">
            <div className="field"><label htmlFor="pf-name">Name</label><input id="pf-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="pf-loc">Location</label><input id="pf-loc" className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></div>
          </div>
          <div className="field"><label htmlFor="pf-head">Headline</label><input id="pf-head" className="input" value={f.headline} onChange={(e) => setF({ ...f, headline: e.target.value })} placeholder="e.g. Billing analyst moving into product management" /></div>
          <div className="field"><label htmlFor="pf-about">About</label><textarea id="pf-about" className="textarea" rows={4} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></div>
          <fieldset className="stack-sm">
            <legend className="strong">Experience</legend>
            {f.experience.map((x, i) => (
              <div key={i} className="profile-edit-row">
                <input className="input" aria-label="Job title" placeholder="Job title" value={x.title} onChange={setRow('experience', i, 'title')} />
                <input className="input" aria-label="Company" placeholder="Company" value={x.company} onChange={setRow('experience', i, 'company')} />
                <input className="input" aria-label="Years" placeholder="2022–present" value={x.years} onChange={setRow('experience', i, 'years')} />
                <button type="button" className="icon-btn" aria-label="Remove" onClick={() => setF({ ...f, experience: f.experience.filter((_, j) => j !== i) })}><Icon name="x" size={16} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-sm btn-ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ ...f, experience: [...f.experience, { title: '', company: '', years: '' }] })}><Icon name="plus" size={14} /> Add experience</button>
          </fieldset>
          <fieldset className="stack-sm">
            <legend className="strong">Education</legend>
            {f.education.map((x, i) => (
              <div key={i} className="profile-edit-row">
                <input className="input" aria-label="School" placeholder="School" value={x.school} onChange={setRow('education', i, 'school')} />
                <input className="input" aria-label="Degree or certificate" placeholder="Degree or certificate" value={x.credential} onChange={setRow('education', i, 'credential')} />
                <input className="input" aria-label="Year" placeholder="Year" value={x.year} onChange={setRow('education', i, 'year')} />
                <button type="button" className="icon-btn" aria-label="Remove" onClick={() => setF({ ...f, education: f.education.filter((_, j) => j !== i) })}><Icon name="x" size={16} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-sm btn-ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ ...f, education: [...f.education, { school: '', credential: '', year: '' }] })}><Icon name="plus" size={14} /> Add education</button>
          </fieldset>
          <div className="field"><label htmlFor="pf-skills">Skills (comma separated)</label><input id="pf-skills" className="input" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></div>
          <div className="field"><label htmlFor="pf-open">Open to (comma separated)</label><input id="pf-open" className="input" value={f.openTo} onChange={(e) => setF({ ...f, openTo: e.target.value })} placeholder="Associate Product Manager, Remote" /></div>
          <div className="row"><button className="btn btn-primary" type="submit">Save profile</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      ) : (
        <div className="profile-body stack">
          <div>
            <h2 className="profile-name">{person.name}</h2>
            {person.headline && <p style={{ margin: '2px 0' }}>{person.headline}</p>}
            <p className="small muted" style={{ margin: 0 }}>{[person.company, person.location].filter(Boolean).join(' · ')}</p>
          </div>
          {person.openTo?.length > 0 && (
            <div className="open-to"><strong className="small">Open to</strong><div className="row" style={{ gap: 6 }}>{person.openTo.map((o) => <span key={o} className="chip">{o}</span>)}</div></div>
          )}
          {person.about && <section><h3>About</h3><p className="muted" style={{ margin: 0 }}>{person.about}</p></section>}
          {person.experience?.length > 0 && (
            <section>
              <h3>Experience</h3>
              <ul className="profile-list">
                {person.experience.map((x, i) => (
                  <li key={i}><span className="profile-list-icon"><Icon name="briefcase" size={16} /></span><div><strong>{x.title}</strong><div className="small">{x.company}</div><div className="small muted">{x.years}</div></div></li>
                ))}
              </ul>
            </section>
          )}
          {person.education?.length > 0 && (
            <section>
              <h3>Education</h3>
              <ul className="profile-list">
                {person.education.map((x, i) => (
                  <li key={i}><span className="profile-list-icon"><Icon name="book" size={16} /></span><div><strong>{x.school}</strong><div className="small">{x.credential}</div><div className="small muted">{x.year}</div></div></li>
                ))}
              </ul>
            </section>
          )}
          {person.skills?.length > 0 && (
            <section><h3>Skills</h3><div className="row" style={{ gap: 6 }}>{person.skills.map((s) => <span key={s} className="chip chip-outline">{s}</span>)}</div></section>
          )}
          {editable && !person.about && !person.experience?.length && <p className="small muted">Add a headline, an About section and your experience so people know who they're talking to.</p>}
        </div>
      )}
    </div>
  );
}
