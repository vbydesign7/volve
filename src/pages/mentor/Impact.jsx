import Icon from '../../components/Icon.jsx';
import { Stat, Avatar } from '../../components/ui.jsx';
import { useMentor } from './common.jsx';

/** Impact: sessions held, rating, mentees hired, reply speed and what mentees said. */
export default function Impact() {
  const { me, impact, mentees } = useMentor();
  const hired = mentees.filter((m) => m.hired);
  return (
    <>
      <div className="page-head"><div><h1>Impact</h1><p>The difference you're making, in numbers and in your mentees' words.</p></div></div>
      <div className="grid grid-4">
        <Stat label="Sessions held" value={impact.held} foot={`${impact.upcoming.length} booked`} />
        <Stat label="Average rating" value={me.rating ? `${me.rating} / 5` : '—'} foot="Shown after 3 reviews" />
        <Stat label="Mentees hired" value={impact.hired} foot={`of ${impact.mentees} mentees`} />
        <Stat label="Average reply time" value={impact.avgReplyHours != null ? `${impact.avgReplyHours} h` : '—'} foot="Target: under 48 hours" />
      </div>
      <div className="grid grid-2">
        <section className="card stack-sm">
          <h2>Hired mentees</h2>
          {hired.length === 0 ? <p className="small muted">When a mentee lands a role, mark them as hired on the Mentees page.</p> : hired.map((m) => (
            <div key={m.request.id} className="row" style={{ gap: 10 }}><Avatar name={m.request.seekerName} /><span><strong>{m.request.seekerName}</strong><span className="small muted" style={{ display: 'block' }}>{m.request.details?.currentRole} → {m.request.details?.field}</span></span></div>
          ))}
        </section>
        <section className="card stack-sm">
          <h2>What mentees say</h2>
          {(me.testimonials || []).length === 0 ? <p className="small muted">Reviews appear after completed sessions.</p> : me.testimonials.map((t, i) => (
            <blockquote key={i} className="testimonial"><Icon name="message" size={14} /> <span>"{t.text}"</span><cite className="small muted">— {t.from}</cite></blockquote>
          ))}
        </section>
      </div>
    </>
  );
}
