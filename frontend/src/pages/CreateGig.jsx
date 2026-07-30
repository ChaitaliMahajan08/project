import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

export default function CreateGig() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    budget: '',
    scheduled_start: '',
    scheduled_end: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/gigs', {
        ...form,
        budget: Number(form.budget),
      });
      navigate(`/gigs/${data.gig_id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create gig');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Post a Gig</h1>
      <p className="mt-1 text-surface-500">Describe what you need and set your budget.</p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-5 p-6">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Title</label>
          <input
            required
            maxLength={120}
            className="input-field"
            placeholder="e.g. Build a React landing page"
            value={form.title}
            onChange={update('title')}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            required
            rows={5}
            className="input-field resize-none"
            placeholder="Be specific about deliverables, timeline, and expectations..."
            value={form.description}
            onChange={update('description')}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Budget (₹)</label>
          <input
            type="number"
            required
            min="1"
            step="50"
            className="input-field"
            value={form.budget}
            onChange={update('budget')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Start</label>
            <input
              type="datetime-local"
              required
              className="input-field"
              value={form.scheduled_start}
              onChange={update('scheduled_start')}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">End</label>
            <input
              type="datetime-local"
              required
              className="input-field"
              value={form.scheduled_end}
              onChange={update('scheduled_end')}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Posting...' : 'Post Gig'}
          </button>
        </div>
      </form>
    </div>
  );
}
