import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { StatusSelect, StatusBadge, EmptyState, useToast } from '../components/ui.jsx';
import AddApplicationModal from '../components/AddApplicationModal.jsx';
import { useStore } from '../lib/store.jsx';
import { STATUSES, isFollowUpDue, daysSinceActivity } from '../lib/rules.js';
import { formatShort } from '../lib/dates.js';

const SORTS = {
  updated: { label: 'Days since update (most first)', fn: (a, b) => daysSinceActivity(b) - daysSinceActivity(a) },
  recent: { label: 'Applied (newest first)', fn: (a, b) => new Date(b.appliedAt || b.createdAt) - new Date(a.appliedAt || a.createdAt) },
  company: { label: 'Company (A–Z)', fn: (a, b) => a.company.localeCompare(b.company) },
};

export default function Applications() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState('recent');
  const [onlyDue, setOnlyDue] = useState(false);
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.applications
      .filter((a) => status === 'All' || a.status === status)
      .filter((a) => !onlyDue || isFollowUpDue(a))
      .filter((a) => !needle || `${a.company} ${a.role} ${a.location}`.toLowerCase().includes(needle))
      .sort(SORTS[sort].fn);
  }, [state.applications, q, status, sort, onlyDue]);

  const setRowStatus = (a, s) => {
    dispatch({ type: 'SET_STATUS', id: a.id, status: s, by: 'user' });
    toast(`${a.company}: status set to ${s}`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My Applications</h1>
          <p>
            {state.applications.length} total · change a status any time, your choice wins over AI.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} /> Add application
        </button>
      </div>

      <div className="card card-tight">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" size={16} />
            <label className="sr-only" htmlFor="app-search">
              Search applications
            </label>
            <input id="app-search" className="input" placeholder="Search company, role or location" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <label className="sr-only" htmlFor="f-status">
            Filter by status
          </label>
          <select id="f-status" className="select" style={{ width: 200 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-sort">
            Sort
          </label>
          <select id="f-sort" className="select" style={{ width: 250 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <label className="checkbox small">
            <input type="checkbox" checked={onlyDue} onChange={(e) => setOnlyDue(e.target.checked)} /> Follow-up due only
          </label>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {rows.length === 0 ? (
          <EmptyState icon="search" title={state.applications.length ? 'No applications match' : 'No applications yet'}>
            {state.applications.length ? 'Try a different status or search.' : 'Add one by hand or paste an application email in the Inbox.'}
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap responsive">
              <table className="table">
                <caption className="sr-only">Your job applications</caption>
                <thead>
                  <tr>
                    <th scope="col">Company and role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Applied</th>
                    <th scope="col">Last update</th>
                    <th scope="col" style={{ textAlign: 'right' }}>
                      Days quiet
                    </th>
                    <th scope="col">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const due = isFollowUpDue(a);
                    return (
                      <tr key={a.id}>
                        <td>
                          <a className="row-link" href={`#/app/applications/${a.id}`}>
                            <div className="cell-main">{a.company}</div>
                            <div className="cell-sub">{a.role}</div>
                          </a>
                        </td>
                        <td>
                          <StatusSelect id={`st-${a.id}`} label={`Status for ${a.company}`} value={a.status} onChange={(s) => setRowStatus(a, s)} />
                        </td>
                        <td className="num">{formatShort(a.appliedAt)}</td>
                        <td className="num">{formatShort(a.lastUpdateAt)}</td>
                        <td className="num" style={{ textAlign: 'right' }}>
                          {due ? <span className="chip chip-warn" title="Follow-up due">{daysSinceActivity(a)} · follow up</span> : daysSinceActivity(a)}
                        </td>
                        <td className="cell-sub">{a.source}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="app-cards" style={{ padding: 12 }}>
              {rows.map((a) => (
                <a key={a.id} className="app-card" href={`#/app/applications/${a.id}`}>
                  <div className="row-between">
                    <strong style={{ color: 'var(--forest)' }}>{a.company}</strong>
                    <StatusBadge status={a.status} />
                  </div>
                  <span className="small muted">{a.role}</span>
                  <span className="small muted">
                    Applied {formatShort(a.appliedAt)} · {daysSinceActivity(a)} days quiet {isFollowUpDue(a) ? '· follow-up due' : ''}
                  </span>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
      {adding && <AddApplicationModal onClose={() => setAdding(false)} />}
    </>
  );
}
