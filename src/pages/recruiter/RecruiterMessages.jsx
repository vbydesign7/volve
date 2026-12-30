import DirectChat from '../../components/DirectChat.jsx';
import { useRecruiter } from './common.jsx';

/** Recruiter messages: direct conversations with candidates. Opened with ?to=&name=&role= from a candidate or profile. */
export default function RecruiterMessages() {
  const { cands } = useRecruiter();
  const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const start = params.get('to') ? { key: params.get('to'), name: params.get('name') || 'Candidate', role: params.get('role') || '' } : null;
  const seen = new Set();
  const contacts = cands.filter((c) => !seen.has(c.key) && seen.add(c.key)).map((c) => ({ key: c.key, name: c.name, role: `Applied for ${c.role}`, photo: c.photo }));
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Messages</h1>
          <p>Talk with candidates directly. Messages are logged so candidates can report anything unwanted.</p>
        </div>
      </div>
      <DirectChat key={start?.key || 'inbox'} start={start} contacts={contacts} title="Candidates" />
    </>
  );
}
