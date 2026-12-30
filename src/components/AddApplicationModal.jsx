import { useState } from 'react';
import { Modal, useToast } from './ui.jsx';
import { useStore } from '../lib/store.jsx';
import { STATUSES } from '../lib/rules.js';

const SOURCES = ['LinkedIn', 'Indeed', 'Company Site', 'Referral', 'Recruiter', 'Other'];

export default function AddApplicationModal({ onClose, preset = {} }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [f, setF] = useState({ company: '', role: '', status: 'Sent', source: 'Company Site', jobUrl: '', location: '', ...preset });
  const [touched, setTouched] = useState(false);
  const missing = !f.company.trim() || !f.role.trim();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = (e) => {
    e.preventDefault();
    setTouched(true);
    if (missing) return;
    dispatch({ type: 'ADD_APPLICATION', app: { ...f, company: f.company.trim(), role: f.role.trim() } });
    toast(`Added ${f.role} at ${f.company}`);
    onClose();
  };
  return (
    <Modal title="Add an application" onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <div className="grid grid-2">
          <div className="field">
            <label htmlFor="add-company">Company *</label>
            <input id="add-company" className="input" value={f.company} onChange={set('company')} aria-invalid={touched && !f.company.trim()} />
            {touched && !f.company.trim() && <span className="error-text">Enter the company name</span>}
          </div>
          <div className="field">
            <label htmlFor="add-role">Job title *</label>
            <input id="add-role" className="input" value={f.role} onChange={set('role')} aria-invalid={touched && !f.role.trim()} />
            {touched && !f.role.trim() && <span className="error-text">Enter the job title</span>}
          </div>
          <div className="field">
            <label htmlFor="add-status">Status</label>
            <select id="add-status" className="select" value={f.status} onChange={set('status')}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="add-source">Source</label>
            <select id="add-source" className="select" value={f.source} onChange={set('source')}>
              {SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="add-location">Location</label>
            <input id="add-location" className="input" value={f.location} onChange={set('location')} placeholder="Remote, Orlando FL…" />
          </div>
          <div className="field">
            <label htmlFor="add-url">Job link</label>
            <input id="add-url" className="input" type="url" value={f.jobUrl} onChange={set('jobUrl')} placeholder="https://" />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Add application
          </button>
        </div>
      </form>
    </Modal>
  );
}
