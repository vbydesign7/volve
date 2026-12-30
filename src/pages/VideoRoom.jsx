import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, useToast } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { navigate } from '../lib/router.js';
import { allMentors } from '../lib/mentors.js';
import { canJoinRoom, joinWindow, jitsiUrl, etLabel, allGroupSessions } from '../lib/mentoring.js';
import seedSessions from '../data/sessions.json';

/** Ask the server for a Daily room; fall back to Jitsi when no provider is configured (or the API isn't there). */
async function getRoomUrl(roomId, minutes, name) {
  try {
    const res = await fetch('/api/video-room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId, minutes }) });
    if (res.ok) {
      const data = await res.json();
      if (data.url) return { provider: 'Daily', url: `${data.url}?userName=${encodeURIComponent(name)}` };
    }
  } catch { /* no API in a static preview: use Jitsi */ }
  return { provider: 'Jitsi Meet', url: jitsiUrl(roomId, name) };
}

/** Everything the room needs to know: title, who's in it, when, and where "Leave" goes. */
function useRoom(id, state) {
  return useMemo(() => {
    const role = state.user.role;
    const back = role === 'mentor' ? '/mentor/dashboard' : '/app/dashboard';
    if (id.startsWith('mr-')) {
      const [reqId, sessionId] = id.slice(3).split('~');
      const r = state.mentorRequests.find((x) => x.id === reqId);
      const ms = state.mentorships[reqId];
      const session = ms?.sessions.find((x) => x.id === sessionId);
      const mentor = allMentors(state).find((m) => m.id === r?.mentorId);
      if (!r || !session) return null;
      return { kind: '1:1', title: `Mentorship session · ${r.details?.field || 'Career'}`, start: session.at, minutes: session.minutes, request: r, session, mentorship: ms,
        people: [{ name: mentor?.name || 'Mentor', role: 'Mentor' }, { name: r.seekerName, role: 'Mentee' }], back: role === 'mentor' ? '/mentor/mentees' : '/app/mentors' };
    }
    if (id.startsWith('gs-')) {
      const all = allGroupSessions(seedSessions, state.mentorSessions, allMentors(state));
      const s = all.find((x) => x.id === id.slice(3));
      if (!s) return null;
      return { kind: 'group', title: s.title, start: s.start, minutes: s.minutes, group: s, people: [{ name: s.host.name, role: 'Host' }], back: role === 'mentor' ? '/mentor/sessions' : '/app/sessions', groupSessions: all };
    }
    return { back };
  }, [id, state]);
}

export default function VideoRoom({ id }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const room = useRoom(id, state);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [stage, setStage] = useState('lobby');
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [mediaError, setMediaError] = useState('');
  const [call, setCall] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [panel, setPanel] = useState(true);
  const [note, setNote] = useState('');
  const isMentor = state.user.role === 'mentor';
  const allowed = room?.title && canJoinRoom(id, { user: state.user, state, groupSessions: room.groupSessions || [] });

  // Camera and microphone check in the lobby.
  useEffect(() => {
    if (!allowed || stage !== 'lobby') return undefined;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError('This browser cannot use a camera here. You can still join and use audio from the call window.');
      return undefined;
    }
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setMediaError('');
      })
      .catch((e) => setMediaError(e.name === 'NotAllowedError' ? 'Camera and microphone are blocked. Allow them in your browser\u2019s address bar, then reload.' : 'No camera or microphone found. You can still join and listen.'));
    return () => { cancelled = true; stopPreview(); };
  }, [allowed, stage]);

  useEffect(() => {
    if (stage !== 'call') return undefined;
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [stage]);

  function stopPreview() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }
  const toggle = (kind) => {
    const tracks = kind === 'audio' ? streamRef.current?.getAudioTracks() : streamRef.current?.getVideoTracks();
    const next = kind === 'audio' ? !mic : !cam;
    tracks?.forEach((t) => { t.enabled = next; });
    kind === 'audio' ? setMic(next) : setCam(next);
  };
  const join = async () => {
    stopPreview(); // release the camera so the call window can use it
    setStage('joining');
    const c = await getRoomUrl(id, room.minutes, state.user.name);
    setCall(c);
    setStage('call');
  };
  const leave = () => {
    if (isMentor && room.kind === '1:1' && room.session.status === 'scheduled') {
      dispatch({ type: 'SESSION_STATUS', id: room.request.id, sessionId: room.session.id, status: 'done' });
    }
    setStage('ended');
  };
  const addNote = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    dispatch({ type: 'ADD_MENTOR_NOTE', id: room.request.id, text: note });
    setNote('');
    toast('Note saved. Only you can see it.');
  };

  if (!room?.title || !allowed) {
    return <div className="card"><EmptyState icon="shield" title="You can't join this session" action={<a className="btn btn-primary" href={`#${room?.back || '/'}`}>Go back</a>}>Only the mentor and the people booked into a session can join its video room.</EmptyState></div>;
  }

  const win = joinWindow(room.start, room.minutes);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  if (stage === 'ended') {
    return (
      <div className="card"><EmptyState icon="check" title="You left the session" action={<div className="row" style={{ justifyContent: 'center' }}><button className="btn btn-secondary" onClick={() => setStage('lobby')}>Rejoin</button><a className="btn btn-primary" href={`#${room.back}`}>Done</a></div>}>
        {isMentor && room.kind === '1:1' ? 'The session is marked as held. Add your notes on the Mentees page.' : 'Thanks for joining. Your mentor may follow up in Messages.'}
      </EmptyState></div>
    );
  }

  if (stage === 'call' || stage === 'joining') {
    return (
      <div className="call">
        <header className="call-head">
          <div style={{ minWidth: 0 }}>
            <strong>{room.title}</strong>
            <div className="small muted">{etLabel(room.start)} · {room.minutes} min · <span className="live-dot" /> {stage === 'joining' ? 'Connecting…' : `${mm}:${ss}`}{call ? ` · ${call.provider}` : ''}</div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {call && <a className="btn btn-sm btn-ghost" href={call.url} target="_blank" rel="noreferrer">Open in new tab <Icon name="external" size={14} /></a>}
            <button className="btn btn-sm btn-secondary hide-sm" onClick={() => setPanel(!panel)} aria-pressed={panel}>{isMentor && room.kind === '1:1' ? 'Notes' : 'Details'}</button>
            <button className="btn btn-sm btn-danger" onClick={leave}>Leave</button>
          </div>
        </header>
        <div className={`call-body${panel ? ' with-panel' : ''}`}>
          <div className="call-stage">
            {call ? (
              <iframe title={`Video call: ${room.title}`} src={call.url} allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-write" />
            ) : <div className="call-connecting"><span className="spinner" /> Setting up your room…</div>}
          </div>
          {panel && (
            <aside className="call-panel">
              <h3>In this session</h3>
              <ul className="call-people">{room.people.map((p) => <li key={p.name}><Avatar name={p.name} size={28} /> <span>{p.name}<span className="small muted" style={{ display: 'block' }}>{p.role}</span></span></li>)}</ul>
              {room.kind === '1:1' && room.request.details?.goal && <><h3>Goal</h3><p className="small">{room.request.details.goal}</p></>}
              {room.kind === 'group' && <><h3>About</h3><p className="small">{room.group.description}</p></>}
              {isMentor && room.kind === '1:1' && (
                <>
                  <h3>Private notes</h3>
                  <form onSubmit={addNote} className="stack-sm">
                    <label className="sr-only" htmlFor="call-note">Add a private note</label>
                    <textarea id="call-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only you can see these" />
                    <button className="btn btn-sm btn-primary" type="submit" disabled={!note.trim()}>Save note</button>
                  </form>
                  {(room.mentorship?.notes || []).slice(0, 3).map((n) => <p key={n.id} className="small call-note">{n.text}</p>)}
                </>
              )}
            </aside>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <a href={`#${room.back}`} className="small row" style={{ gap: 4, textDecoration: 'none' }}><Icon name="chevronLeft" size={14} /> Back</a>
      <div className="lobby">
        <div className="lobby-preview">
          <video ref={videoRef} autoPlay muted playsInline className={cam ? '' : 'off'} aria-label="Your camera preview" />
          {(!cam || mediaError) && <div className="lobby-avatar"><Avatar name={state.user.name} src={state.user.photo} size={96} /></div>}
          <div className="lobby-controls">
            <button className={`round-btn${mic ? '' : ' off'}`} onClick={() => toggle('audio')} aria-pressed={!mic} aria-label={mic ? 'Mute microphone' : 'Unmute microphone'}><Icon name={mic ? 'mic' : 'micOff'} size={20} /></button>
            <button className={`round-btn${cam ? '' : ' off'}`} onClick={() => toggle('video')} aria-pressed={!cam} aria-label={cam ? 'Turn camera off' : 'Turn camera on'}><Icon name={cam ? 'video' : 'videoOff'} size={20} /></button>
          </div>
        </div>
        <div className="lobby-info stack">
          <span className="chip" style={{ alignSelf: 'flex-start' }}><Icon name="video" size={12} /> {room.kind === '1:1' ? '1:1 video session' : 'Group video session'}</span>
          <h1 style={{ margin: 0 }}>{room.title}</h1>
          <p className="muted" style={{ margin: 0 }}>{etLabel(room.start)} · {room.minutes} minutes</p>
          <div className="stack-sm">{room.people.map((p) => <div key={p.name} className="row" style={{ gap: 8 }}><Avatar name={p.name} size={28} /><span><strong>{p.name}</strong> <span className="small muted">· {p.role}</span></span></div>)}</div>
          {mediaError ? <div className="banner warn small"><span className="banner-icon"><Icon name="video" size={14} /></span><span>{mediaError}</span></div> : <p className="small muted" style={{ margin: 0 }}>Check your camera and microphone, then join. You can share your screen once you're in.</p>}
          {win === 'early' && <p className="small" style={{ margin: 0 }}><Icon name="clock" size={12} /> The session starts {etLabel(room.start)}. You can open the room early to test it.</p>}
          {win === 'ended' && <p className="small muted" style={{ margin: 0 }}>This session's scheduled time has passed. The room is still available.</p>}
          <div className="row">
            <button className="btn btn-primary btn-lg" onClick={join} disabled={stage === 'joining'}><Icon name="video" size={18} /> {win === 'open' ? 'Join session' : 'Open room'}</button>
          </div>
          <p className="small muted" style={{ margin: 0 }}>Video runs on {`Daily or Jitsi Meet`}. Sessions aren't recorded.</p>
        </div>
      </div>
    </>
  );
}
