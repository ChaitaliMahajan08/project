import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import api from '../api/client';
import ReviewModal from '../components/ReviewModal';
import { formatCurrency, formatDateTime, statusColor } from '../utils/format';
import { useAuth } from '../context/AuthContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const TABS = [
  { id: 'posted', label: 'My Posted Gigs' },
  { id: 'applications', label: 'My Applications' },
  { id: 'completed', label: 'Completed History' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('posted');
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchDashboard = () => {
    setLoading(true);
    api
      .get('/users/dashboard')
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  const { summary, charts, postedGigs, myApplications, completedGigs } = data;

  const earningsChartData = {
    labels: charts.monthlyEarnings.map((m) => m.month),
    datasets: [
      {
        label: 'Earnings (₹)',
        data: charts.monthlyEarnings.map((m) => m.total),
        backgroundColor: 'rgba(238, 119, 20, 0.7)',
        borderRadius: 6,
      },
    ],
  };

  const statusLabels = charts.completionStats.map((s) => s.status);
  const statusCounts = charts.completionStats.map((s) => s.count);
  const statusColors = ['#22c55e', '#f59e0b', '#3b82f6', '#ef4444'];

  const completionChartData = {
    labels: statusLabels.length ? statusLabels : ['No data'],
    datasets: [
      {
        data: statusCounts.length ? statusCounts : [1],
        backgroundColor: statusColors.slice(0, statusLabels.length || 1),
        borderWidth: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.15)' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
          Hey, {user?.name?.split(' ')[0]}
        </h1>
        <p className="mt-1 text-surface-500">Your campus gig activity at a glance.</p>
      </div>

      {/* Summary cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Earnings', value: formatCurrency(summary.earnings), icon: '💰' },
          { label: 'Total Spent', value: formatCurrency(summary.spent), icon: '📤' },
          { label: 'Active Gigs', value: summary.activeGigs, icon: '⚡' },
          { label: 'Completed', value: summary.completedGigs, icon: '✓' },
        ].map((card) => (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-surface-500">{card.label}</p>
              <span className="text-lg">{card.icon}</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-surface-700 dark:text-surface-200">
            Monthly Earnings
          </h3>
          <div className="h-56">
            {charts.monthlyEarnings.length ? (
              <Bar data={earningsChartData} options={chartOptions} />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-surface-500">
                No earnings data yet
              </div>
            )}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-surface-700 dark:text-surface-200">
            Gig Status Breakdown
          </h3>
          <div className="mx-auto h-56 max-w-[220px]">
            <Doughnut
              data={completionChartData}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-surface-100 p-1 dark:bg-surface-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'bg-white text-brand-700 shadow-sm dark:bg-surface-700 dark:text-brand-300'
                : 'text-surface-600 hover:text-surface-900 dark:text-surface-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {tab === 'posted' && (
          <div className="divide-y divide-surface-100 dark:divide-surface-700">
            {postedGigs.length === 0 ? (
              <p className="p-6 text-sm text-surface-500">You haven't posted any gigs yet.</p>
            ) : (
              postedGigs.map((g) => (
                <div key={g.gig_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">{g.title}</p>
                    <p className="text-xs text-surface-500">
                      {formatDateTime(g.scheduled_start)} · {g.application_count} bids
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`badge ${statusColor(g.status)}`}>{g.status}</span>
                    <span className="font-semibold text-brand-600">{formatCurrency(g.budget)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'applications' && (
          <div className="divide-y divide-surface-100 dark:divide-surface-700">
            {myApplications.length === 0 ? (
              <p className="p-6 text-sm text-surface-500">No applications yet.</p>
            ) : (
              myApplications.map((a) => (
                <div key={a.app_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">{a.title}</p>
                    <p className="text-xs text-surface-500">
                      Posted by {a.poster_name} · Bid: {formatCurrency(a.bid_amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${statusColor(a.status)}`}>{a.status}</span>
                    <span className={`badge ${statusColor(a.gig_status)}`}>{a.gig_status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'completed' && (
          <div className="divide-y divide-surface-100 dark:divide-surface-700">
            {completedGigs.length === 0 ? (
              <p className="p-6 text-sm text-surface-500">No completed gigs yet.</p>
            ) : (
              completedGigs.map((g) => (
                <div key={g.gig_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">{g.title}</p>
                    <p className="text-xs text-surface-500">
                      Role: {g.role} · {formatDateTime(g.scheduled_end)}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setReviewTarget({
                        gig: g,
                        revieweeId: g.role === 'poster' ? g.worker_id : g.poster_id,
                        revieweeName: g.role === 'poster' ? g.worker_name : g.poster_name,
                      })
                    }
                    className="btn-secondary text-xs"
                  >
                    Leave Review
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          gig={reviewTarget.gig}
          revieweeId={reviewTarget.revieweeId}
          revieweeName={reviewTarget.revieweeName}
          onClose={() => setReviewTarget(null)}
          onSuccess={fetchDashboard}
        />
      )}
    </div>
  );
}
