import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import ApplyModal from '../components/ApplyModal';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime, statusColor } from '../utils/format';

export default function GigDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const fetchGig = () => {
    setLoading(true);
    api
      .get(`/gigs/${id}`)
      .then(({ data }) => setGig(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchGig();
  }, [id]);

  const handleAccept = async (appId) => {
    setActionMsg('');
    setActionErr('');
    try {
      await api.patch(`/applications/${appId}/accept`);
      setActionMsg('Bid accepted — escrow hold created.');
      fetchGig();
    } catch (err) {
      setActionErr(err.response?.data?.error || 'Failed to accept bid');
    }
  };

  const handleComplete = async () => {
    setActionMsg('');
    setActionErr('');
    try {
      await api.patch(`/gigs/${id}/complete`);
      setActionMsg('Gig marked complete. Payout recorded.');
      fetchGig();
    } catch (err) {
      setActionErr(err.response?.data?.error || 'Failed to complete gig');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="py-16 text-center">
        <p className="text-surface-500">Gig not found.</p>
        <Link to="/" className="mt-2 inline-block text-brand-600">Back to feed</Link>
      </div>
    );
  }

  const isPoster = user?.user_id === gig.poster_id;
  const hasApplied = gig.applications?.some((a) => a.applicant_id === user?.user_id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-surface-500 hover:text-brand-600">
        ← Back to explore
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`badge ${statusColor(gig.status)}`}>{gig.status}</span>
            <h1 className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">{gig.title}</h1>
            <p className="mt-1 text-sm text-surface-500">
              Posted by {gig.poster_name}
              {gig.poster_rating > 0 && (
                <span className="ml-2 text-amber-500">★ {Number(gig.poster_rating).toFixed(1)}</span>
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-brand-600">{formatCurrency(gig.budget)}</p>
            <p className="text-xs text-surface-500">budget</p>
          </div>
        </div>

        <p className="mt-5 leading-relaxed text-surface-600 dark:text-surface-300">{gig.description}</p>

        <div className="mt-5 flex flex-wrap gap-4 text-sm text-surface-500">
          <span>📅 {formatDateTime(gig.scheduled_start)} → {formatDateTime(gig.scheduled_end)}</span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {gig.status === 'OPEN' && user && !isPoster && !hasApplied && (
            <button onClick={() => setShowApply(true)} className="btn-primary">
              Submit Bid
            </button>
          )}
          {isPoster && gig.status === 'ASSIGNED' && (
            <button onClick={handleComplete} className="btn-primary">
              Mark Complete & Pay Out
            </button>
          )}
        </div>

        {actionMsg && (
          <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
            {actionMsg}
          </p>
        )}
        {actionErr && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {actionErr}
          </p>
        )}
      </div>

      {/* Bids section */}
      <div className="card mt-6 p-6">
        <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
          Applications ({gig.applications?.length || 0})
        </h2>

        {!gig.applications?.length ? (
          <p className="mt-4 text-sm text-surface-500">No bids yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {gig.applications.map((app) => (
              <div
                key={app.app_id}
                className="rounded-lg border border-surface-200 p-4 dark:border-surface-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">
                      {app.applicant_name}
                      {app.applicant_rating > 0 && (
                        <span className="ml-2 text-sm text-amber-500">
                          ★ {Number(app.applicant_rating).toFixed(1)}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-surface-600 dark:text-surface-300">{app.pitch}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-brand-600">{formatCurrency(app.bid_amount)}</p>
                    <span className={`badge mt-1 ${statusColor(app.status)}`}>{app.status}</span>
                  </div>
                </div>
                {isPoster && gig.status === 'OPEN' && app.status === 'PENDING' && (
                  <button
                    onClick={() => handleAccept(app.app_id)}
                    className="btn-primary mt-3 text-xs"
                  >
                    Accept Bid
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showApply && (
        <ApplyModal gig={gig} onClose={() => setShowApply(false)} onSuccess={fetchGig} />
      )}
    </div>
  );
}
