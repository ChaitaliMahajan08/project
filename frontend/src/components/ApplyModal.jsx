import { useState } from 'react';
import api from '../api/client';
import { formatCurrency } from '../utils/format';

export default function ApplyModal({ gig, onClose, onSuccess }) {
  const [bidAmount, setBidAmount] = useState('');
  const [pitch, setPitch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post(`/gigs/${gig.gig_id}/apply`, {
        bid_amount: Number(bidAmount),
        pitch,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-surface-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Apply to Gig</h2>
        <p className="mt-1 text-sm text-surface-500">{gig.title}</p>
        <p className="mt-2 text-sm">
          Budget: <span className="font-semibold text-brand-600">{formatCurrency(gig.budget)}</span>
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Your Bid (₹)</label>
            <input
              type="number"
              min="1"
              step="50"
              required
              className="input-field"
              placeholder={`Max ${gig.budget}`}
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Pitch</label>
            <textarea
              required
              rows={4}
              className="input-field resize-none"
              placeholder="Why you're the right fit for this gig..."
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Submitting...' : 'Submit Bid'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
