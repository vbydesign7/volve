import { useState } from 'react';
import Icon from './Icon.jsx';
import { Modal, useToast } from './ui.jsx';
import { useStore } from '../lib/store.jsx';

export default function FeedbackModal({ screen, onClose }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const submit = () => {
    dispatch({ type: 'ADD_FEEDBACK', feedback: { screen, rating, comment: comment.trim() } });
    toast('Thanks! Your feedback goes straight to the product team.');
    onClose();
  };
  return (
    <Modal
      title="How is this screen working for you?"
      onClose={onClose}
      actions={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={!rating}>
            Send feedback
          </button>
        </>
      }
    >
      <p className="muted">Screen: {screen}</p>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">Rating</legend>
        <div className="row" style={{ marginTop: 8 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className="icon-btn"
              onClick={() => setRating(n)}
              aria-label={`${n} out of 5`}
              aria-pressed={rating === n}
              style={{ color: n <= rating ? 'var(--forest)' : 'var(--stone)' }}
            >
              <Icon name="star" size={24} fill={n <= rating ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="fb-comment">What could be better? (optional)</label>
        <textarea id="fb-comment" className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Anything confusing, slow or missing" />
      </div>
    </Modal>
  );
}
