import { Link } from 'react-router-dom';
import { formatCurrency, formatDateTime, statusColor } from '../utils/format';

export default function GigCard({ gig, onApply }) {
  return (
    <article className="card group flex flex-col p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link
            to={`/gigs/${gig.gig_id}`}
            className="line-clamp-1 text-base font-semibold text-surface-900 transition group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400"
          >
            {gig.title}
          </Link>
          <p className="mt-0.5 text-sm text-surface-500">
            by {gig.poster_name}
            {gig.poster_rating > 0 && (
              <span className="ml-1.5 text-amber-500">★ {Number(gig.poster_rating).toFixed(1)}</span>
            )}
          </p>
        </div>
        <span className={`badge shrink-0 ${statusColor(gig.status)}`}>{gig.status}</span>
      </div>

      <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-surface-600 dark:text-surface-300">
        {gig.description}
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {gig.categories &&
          gig.categories.split(',').map((cat) => (
            <span
              key={cat}
              className="badge bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-300"
            >
              {cat.trim()}
            </span>
          ))}
      </div>

      <div className="flex items-end justify-between border-t border-surface-100 pt-4 dark:border-surface-700">
        <div>
          <p className="text-lg font-bold text-brand-600 dark:text-brand-400">
            {formatCurrency(gig.budget)}
          </p>
          <p className="text-xs text-surface-500">{formatDateTime(gig.scheduled_start)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-surface-500">
            {gig.application_count || 0} bid{gig.application_count !== 1 ? 's' : ''}
          </span>
          {gig.status === 'OPEN' && onApply && (
            <button onClick={() => onApply(gig)} className="btn-primary text-xs">
              Apply
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
