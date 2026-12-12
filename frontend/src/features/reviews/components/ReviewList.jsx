import Stars from './Stars';
import { dateStr } from '../../../shared/utils/format';

export default function ReviewList({ summary, reviews, emptyText = 'No reviews yet.' }) {
    return (
        <div>
            {summary && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 mb-6 flex flex-wrap items-center gap-8">
                    <div className="text-center">
                        <p className="text-5xl font-black text-gray-900 dark:text-white">{Number(summary.average).toFixed(1)}</p>
                        <Stars value={summary.average} />
                        <p className="text-sm text-gray-500 mt-1">{summary.count} review{summary.count === 1 ? '' : 's'}</p>
                    </div>
                    <div className="flex-1 min-w-[200px] space-y-1">
                        {[5, 4, 3, 2, 1].map((n) => (
                            <div key={n} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                                <span className="w-3">{n}</span><i className="ri-star-fill text-amber-400"></i>
                                <div className="flex-1 h-2 rounded bg-gray-100 dark:bg-gray-700 overflow-hidden">
                                    <div className="h-full bg-amber-400" style={{ width: `${summary.count ? (summary.distribution[n] / summary.count) * 100 : 0}%` }}></div>
                                </div>
                                <span className="w-6 text-right">{summary.distribution[n]}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            {reviews.length === 0 && <p className="text-center py-10 text-gray-500">{emptyText}</p>}
            <div className="space-y-4">
                {reviews.map((r) => (
                    <div key={r.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5">
                        <div className="flex flex-wrap justify-between gap-2">
                            <div><p className="font-bold text-gray-900 dark:text-white">{r.reviewer_name}</p><p className="text-xs text-gray-500">{r.item} · {dateStr(r.created_at)}</p></div>
                            <Stars value={r.rating} size="text-base" />
                        </div>
                        <p className="mt-2 text-gray-700 dark:text-gray-300">{r.comment}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
