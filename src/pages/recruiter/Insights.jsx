import { Stat } from '../../components/ui.jsx';
import { BADGE_THRESHOLD } from '../../lib/recruiting.js';
import { useRecruiter } from './common.jsx';

/** Insights: response speed, the badge score, stage funnel, applicants per role and offers. */
export default function Insights() {
  const { metrics } = useRecruiter();
  const max = Math.max(1, ...metrics.funnel.map((s) => s.count));
  const maxJob = Math.max(1, ...metrics.perJob.map((j) => j.applicants));
  return (
    <>
      <div className="page-head"><div><h1>Insights</h1><p>How quickly you reply and where candidates are in your pipeline.</p></div></div>
      <div className="grid grid-4">
        <Stat label="Avg. days to first response" value={metrics.avgFirstResponseDays ?? '—'} foot="From application to first status change" />
        <Stat label="Updated within 14 days" value={`${metrics.responsiveRate}%`} foot={`Responsive Employer badge at ${BADGE_THRESHOLD}%`} />
        <Stat label="Offers made" value={metrics.offers} foot={`${metrics.accepted} accepted`} />
        <Stat label="Candidates" value={metrics.total} foot={`${metrics.open} open · ${metrics.waiting} waiting 10+ days`} />
      </div>
      <div className="grid grid-2">
        <section className="card stack-sm" aria-labelledby="funnel-h">
          <h2 id="funnel-h">Pipeline by stage</h2>
          <ul className="bars">
            {metrics.funnel.map((s) => (
              <li key={s.id}><span className="bar-label">{s.label}</span><span className="bar-track"><span className="bar-fill" style={{ width: `${(s.count / max) * 100}%` }} /></span><span className="num bar-value">{s.count}</span></li>
            ))}
          </ul>
        </section>
        <section className="card stack-sm" aria-labelledby="jobs-h">
          <h2 id="jobs-h">Applicants per open role</h2>
          {metrics.perJob.length === 0 ? <p className="small muted">No open roles.</p> : (
            <ul className="bars">
              {metrics.perJob.map((j) => (
                <li key={j.id}><span className="bar-label">{j.title}</span><span className="bar-track"><span className="bar-fill alt" style={{ width: `${(j.applicants / maxJob) * 100}%` }} /></span><span className="num bar-value">{j.applicants}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="small muted">Numbers come from this browser's demo data and update as you change statuses.</p>
    </>
  );
}
