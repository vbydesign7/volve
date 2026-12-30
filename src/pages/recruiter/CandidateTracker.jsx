import { useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, StatusSelect, EmptyState } from '../../components/ui.jsx';
import { navigate } from '../../lib/router.js';
import { STAGES, stageOf, statusForStage, isWaiting } from '../../lib/recruiting.js';
import { useRecruiter } from './common.jsx';
import { useCandidateActions, CandidateModal, CloseLoopModal, DaysChip } from './shared.jsx';

const VIEWS = [
  { id: 'board', label: 'Board', to: '/recruiter/candidates' },
  { id: 'list', label: 'Master list', to: '/recruiter/candidates/list' },
];

/** Candidate tracker: a Board (drag a card to change stage) and a Master list (table), with filters and Close the loop. */
export default function CandidateTracker({ view = 'board' }) {
  const { company, cands, jobs } = useRecruiter();
  const { setStatus } = useCandidateActions();
  const [role, setRole] = useState('All roles');
  const [q, setQ] = useState('');
  const [waitingOnly, setWaitingOnly] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [closing, setClosing] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(null);

  const roles = ['All roles', ...Array.from(new Set([...jobs.map((j) => j.title), ...cands.map((c) => c.role)]))];
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return cands
      .filter((c) => role === 'All roles' || c.role === role)
      .filter((c) => !waitingOnly || isWaiting(c))
      .filter((c) => !n || `${c.name} ${c.headline} ${c.location} ${(c.skills || []).join(' ')}`.toLowerCase().includes(n));
  }, [cands, role, q, waitingOnly]);

  const moveTo = (c, stageId) => {
    if (!c || stageOf(c.status) === stageId) return;
    setStatus(c, statusForStage(stageId));
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Candidate tracker</h1>
          <p>Every change here updates the candidate's own tracker in volve., so nobody is left guessing.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setClosing(true)}><Icon name="check" size={16} /> Close the loop</button>
      </div>
      <div className="segmented tracker-tabs" role="tablist" aria-label="Candidate tracker views">
        {VIEWS.map((v) => <button key={v.id} role="tab" aria-selected={view === v.id} aria-pressed={view === v.id} onClick={() => navigate(v.to)}>{v.label}</button>)}
      </div>
      <div className="card card-tight toolbar" role="search">
        <div className="search">
          <Icon name="search" size={16} />
          <label className="sr-only" htmlFor="ct-q">Search candidates</label>
          <input id="ct-q" className="input" placeholder="Name, skill or location" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="sr-only" htmlFor="ct-role">Filter by role</label>
        <select id="ct-role" className="select" style={{ width: 230 }} value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r}>{r}</option>)}</select>
        <label className="checkbox small"><input type="checkbox" checked={waitingOnly} onChange={(e) => setWaitingOnly(e.target.checked)} /> Waiting 10+ days</label>
        <span className="small muted" style={{ marginLeft: 'auto' }}><strong className="num">{list.length}</strong> candidates</span>
      </div>

      {list.length === 0 ? (
        <div className="card"><EmptyState icon="users" title="No candidates match">Try another role or clear the search.</EmptyState></div>
      ) : view === 'board' ? (
        <div className="board" aria-label="Pipeline board">
          {STAGES.map((s) => {
            const col = list.filter((c) => stageOf(c.status) === s.id);
            return (
              <section key={s.id} className={`board-col${over === s.id ? ' drop' : ''}`} aria-label={`${s.label}, ${col.length} candidates`}
                onDragOver={(e) => { e.preventDefault(); setOver(s.id); }} onDragLeave={() => setOver(null)}
                onDrop={(e) => { e.preventDefault(); setOver(null); moveTo(list.find((c) => c.id === dragId), s.id); setDragId(null); }}>
                <header className="board-col-head"><strong>{s.label}</strong><span className="count-pill">{col.length}</span></header>
                {col.map((c) => (
                  <article key={c.id} className={`board-card${isWaiting(c) ? ' waiting' : ''}`} draggable onDragStart={() => setDragId(c.id)} onDragEnd={() => setDragId(null)}>
                    <button className="link-btn row" style={{ gap: 8, flexWrap: 'nowrap', textAlign: 'left', width: '100%' }} onClick={() => setViewing(c)}>
                      <Avatar name={c.name} src={c.photo} size={30} />
                      <span style={{ minWidth: 0 }}><strong>{c.name}</strong><span className="small muted" style={{ display: 'block' }}>{c.role}</span></span>
                    </button>
                    <div className="row-between" style={{ gap: 6 }}>
                      {c.source === 'volve' ? <span className="chip">volve.</span> : <span />}
                      <DaysChip c={c} />
                    </div>
                    <label className="sr-only" htmlFor={`mv-${c.id}`}>Move {c.name} to</label>
                    <select id={`mv-${c.id}`} className="select select-sm" value={stageOf(c.status)} onChange={(e) => moveTo(c, e.target.value)}>
                      {STAGES.map((x) => <option key={x.id} value={x.id}>{x.id === stageOf(c.status) ? `In ${x.label}` : `Move to ${x.label}`}</option>)}
                    </select>
                  </article>
                ))}
                {col.length === 0 && <p className="small muted board-empty">Drop a candidate here</p>}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="table master-table">
              <caption className="sr-only">All candidates at {company}</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Candidate</th><th scope="col">Role applied for</th><th scope="col">Stage</th><th scope="col">Status (visible to candidate)</th><th scope="col">Days since update</th><th scope="col">Source</th></tr></thead>
              <tbody>
                {list.map((c, i) => (
                  <tr key={c.id}>
                    <td className="num muted">{i + 1}</td>
                    <td>
                      <button className="link-btn row" style={{ gap: 10, flexWrap: 'nowrap', textAlign: 'left' }} onClick={() => setViewing(c)}>
                        <Avatar name={c.name} src={c.photo} size={30} />
                        <span><span className="cell-main">{c.name}</span><span className="cell-sub" style={{ display: 'block' }}>{c.location}</span></span>
                      </button>
                    </td>
                    <td className="cell-sub">{c.role}</td>
                    <td>{STAGES.find((s) => s.id === stageOf(c.status)).label}</td>
                    <td><StatusSelect id={`ml-${c.id}`} label={`Status for ${c.name}`} value={c.status} onChange={(s) => setStatus(c, s)} /></td>
                    <td><DaysChip c={c} /></td>
                    <td>{c.source === 'volve' ? <span className="chip">volve. member</span> : <span className="small muted">Applicant</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="small muted">Drag a card between columns, or use the menu on the card. Sample applicants are fictional.</p>
      {viewing && <CandidateModal c={cands.find((x) => x.id === viewing.id) || viewing} onClose={() => setViewing(null)} />}
      {closing && <CloseLoopModal cands={list} company={company} onClose={() => setClosing(false)} />}
    </>
  );
}
