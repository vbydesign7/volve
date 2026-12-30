import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { STATUSES, STATUS_GROUP } from '../lib/rules.js';

export function Logo({ onDark = false, href = '#/' }) {
  return (
    <a className={`logo${onDark ? ' on-dark' : ''}`} href={href} aria-label="volve. home">
      volve<span className="dot">.</span>
    </a>
  );
}

export function StatusBadge({ status }) {
  const group = STATUS_GROUP[status] || 'waiting';
  return <span className={`badge badge-${group}`}>{status}</span>;
}

export function StatusSelect({ value, onChange, label = 'Status', id }) {
  const group = STATUS_GROUP[value] || 'waiting';
  return (
    <>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={`select status-select badge-${group}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => e.stopPropagation()}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </>
  );
}

export function Avatar({ name = '', large = false, src = null, size = null }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.36) } : undefined;
  if (src) return <img className={`avatar avatar-img${large ? ' avatar-lg' : ''}`} style={style} src={src} alt="" />;
  return (
    <span className={`avatar${large ? ' avatar-lg' : ''}`} style={style} aria-hidden="true">
      {initials || '?'}
    </span>
  );
}

export function Stat({ label, value, foot }) {
  return (
    <div className="card card-tight stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {foot && <span className="stat-foot">{foot}</span>}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      {children && <p className="muted" style={{ maxWidth: 420 }}>{children}</p>}
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children, actions, large = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const focusable = el?.querySelector('input, textarea, select, button:not([data-close])');
    (focusable || el)?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && el) {
        const items = el.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${large ? ' modal-lg' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref} tabIndex={-1}>
        <div className="row-between">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog" data-close>
            <Icon name="x" />
          </button>
        </div>
        {children}
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((text, kind = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function CopyBox({ value, label = 'Copy' }) {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast('Copied to clipboard');
    } catch {
      toast('Copy failed: select the text and copy it', 'error');
    }
  };
  return (
    <div className="copy-box">
      <code>{value}</code>
      <button className="btn btn-sm btn-secondary" onClick={copy} type="button">
        <Icon name="copy" size={14} /> {label}
      </button>
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true" />
      <span className="stack-sm" style={{ gap: 0 }}>
        <span style={{ fontWeight: 600 }}>{label}</span>
        {hint && <span className="hint">{hint}</span>}
      </span>
    </label>
  );
}

export function ConfidenceMeter({ value }) {
  const pct = Math.round((value || 0) * 100);
  return (
    <span className="row" style={{ gap: 8 }}>
      <span className={`meter${value < 0.8 ? ' low' : ''}`} role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="AI confidence">
        <span style={{ width: `${pct}%` }} />
      </span>
      <span className="small num">{pct}%</span>
    </span>
  );
}
