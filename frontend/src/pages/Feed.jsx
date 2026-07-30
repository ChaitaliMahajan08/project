import { useEffect, useState } from 'react';
import api from '../api/client';
import GigCard from '../components/GigCard';
import ApplyModal from '../components/ApplyModal';
import { useDebounce } from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';

export default function Feed() {
  const { user } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [sort, setSort] = useState('newest');
  const [selectedGig, setSelectedGig] = useState(null);

  const debouncedSearch = useDebounce(search);

  const fetchGigs = () => {
    setLoading(true);
    const params = { sort, status: 'OPEN' };
    if (debouncedSearch) params.q = debouncedSearch;
    if (category) params.category = category;
    if (minBudget) params.minBudget = minBudget;
    if (maxBudget) params.maxBudget = maxBudget;

    api
      .get('/gigs', { params })
      .then(({ data }) => setGigs(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/gigs/categories').then(({ data }) => setCategories(data)).catch(console.error);
  }, []);

  useEffect(() => {
    fetchGigs();
  }, [debouncedSearch, category, minBudget, maxBudget, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Explore Gigs</h1>
        <p className="mt-1 text-surface-500">
          Browse campus micro-tasks — tutoring, design, dev, and more.
        </p>
      </div>

      {/* Filters */}
      <div className="card mb-6 p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            placeholder="Search gigs..."
            className="input-field lg:col-span-2"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Min ₹"
            className="input-field"
            value={minBudget}
            onChange={(e) => setMinBudget(e.target.value)}
          />
          <input
            type="number"
            placeholder="Max ₹"
            className="input-field"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-surface-500">Sort:</span>
          {[
            { value: 'newest', label: 'Newest' },
            { value: 'budget_high', label: 'Budget ↓' },
            { value: 'budget_low', label: 'Budget ↑' },
            { value: 'date_soon', label: 'Starting soon' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSort(opt.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                sort === opt.value
                  ? 'bg-brand-600 text-white'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200 dark:bg-surface-700 dark:text-surface-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card h-52 animate-pulse bg-surface-100 dark:bg-surface-800" />
          ))}
        </div>
      ) : gigs.length === 0 ? (
        <div className="card py-16 text-center">
          <p className="text-surface-500">No gigs match your filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gigs.map((gig) => (
            <GigCard
              key={gig.gig_id}
              gig={gig}
              onApply={user ? setSelectedGig : undefined}
            />
          ))}
        </div>
      )}

      {selectedGig && (
        <ApplyModal
          gig={selectedGig}
          onClose={() => setSelectedGig(null)}
          onSuccess={fetchGigs}
        />
      )}
    </div>
  );
}
