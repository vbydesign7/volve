import { useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, Modal } from '../../components/ui.jsx';
import Profile from '../../components/Profile.jsx';
import { workTypeOf } from '../../lib/matching.js';
import { useRecruiter } from './common.jsx';
import { useCandidateActions } from './shared.jsx';
import people from '../../data/network.json';

/** Talent search: job seekers whose profile says they're open to work. Only profile details they chose to show. */
export default function TalentSearch() {
  const { state } = useRecruiter();
  const { openChat } = useCandidateActions();
  const [q, setQ] = useState('');
  const [type, setType] = useState('Any');
  const [viewing, setViewing] = useState(null);

  const talent = useMemo(() => {
    const members = Object.values(state.accounts)
      .filter((a) => a.role === 'seeker' && (a.openTo?.length || a.headline))
      .map((a) => ({ key: a.email.toLowerCase(), name: a.name, headline: a.headline || `Looking for ${a.targetRole || 'a new role'}`, location: a.location || '', skills: a.skills || [], openTo: a.openTo || [a.targetRole].filter(Boolean), photo: a.photo, about: a.about, experience: a.experience, education: a.education, member: true }));
    const community = people.filter((p) => p.type === 'Peer').map((p) => ({ ...p, key: `net:${p.id}`, openTo: [p.company === 'Open to work' ? 'Open to work' : 'Open to new roles'], member: false }));
    return [...members, ...community];
  }, [state.accounts]);

  const list = talent.filter((t) => {
    const n = q.trim().toLowerCase();
    const text = `${t.name} ${t.headline} ${t.location} ${(t.skills || []).join(' ')} ${(t.openTo || []).join(' ')}`.toLowerCase();
    return (!n || n.split(/\s+/).every((w) => text.includes(w))) && (type === 'Any' || workTypeOf({ location: t.location }) === type || (t.openTo || []).some((o) => o.toLowerCase().includes(type.toLowerCase())));
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Talent search</h1>
          <p>People on volve. who are open to work. Search by role, skill or location, then send a message.</p>
        </div>
      </div>
      <div className="card card-tight toolbar" role="search">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="ts-q">Search talent</label>
          <input id="ts-q" className="input" placeholder="e.g. product, Salesforce, Orlando" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="segmented" role="group" aria-label="Work type">
          {['Any', 'Remote', 'Hybrid', 'In office'].map((t) => <button key={t} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
        </div>
        <span className="small muted" style={{ marginLeft: 'auto' }}><strong className="num">{list.length}</strong> people</span>
      </div>
      {list.length === 0 ? <div className="card"><EmptyState icon="search" title="No one matches">Try fewer words or another work type.</EmptyState></div> : (
        <div className="grid grid-2">
          {list.map((t) => (
            <article key={t.key} className="card stack-sm">
              <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <Avatar name={t.name} src={t.photo} size={52} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0 }}>{t.name}</h3>
                  <div className="small">{t.headline}</div>
                  <div className="small muted">{t.location}</div>
                </div>
              </div>
              {t.openTo?.length > 0 && <div className="row" style={{ gap: 6 }}><span className="small strong">Open to:</span>{t.openTo.map((o) => <span key={o} className="chip">{o}</span>)}</div>}
              {t.skills?.length > 0 && <div className="row" style={{ gap: 6 }}>{t.skills.slice(0, 5).map((s) => <span key={s} className="chip chip-outline">{s}</span>)}</div>}
              <div className="row" style={{ gap: 8, marginTop: 'auto' }}>
                <button className="btn btn-sm btn-secondary" onClick={() => setViewing(t)}>View profile</button>
                <button className="btn btn-sm btn-primary" onClick={() => openChat(t)}><Icon name="message" size={14} /> Message</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="small muted">Only people who added "Open to" or a headline to their volve. profile appear here. Community profiles are fictional samples.</p>
      {viewing && (
        <Modal title="Profile" onClose={() => setViewing(null)} large>
          <div style={{ margin: -20 }}><Profile person={viewing} onMessage={() => { setViewing(null); openChat(viewing); }} /></div>
        </Modal>
      )}
    </>
  );
}
