import { useState } from 'react';
import api from '../api/client';

export default function ReviewModal({ gig, revieweeId, revieweeName, onClose, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/users/reviews', {
        gig_id: gig.gig_id,
        reviewee_id: revieweeId,
        rating,
        comments,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-surface-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Rate Experience</h2>
        <p className="mt-1 text-sm text-surface-500">
          How was working with <span className="font-medium">{revieweeName}</span> on "{gig.title}"?
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-2xl transition ${
                    star <= rating ? 'text-amber-400' : 'text-surface-300 dark:text-surface-600'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Comments (optional)</label>
            <textarea
              rows={3}
              className="input-field resize-none"
              placeholder="Share your experience..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Skip
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
