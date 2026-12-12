import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tailorRequestApi } from '../services/tailorRequestApi';
import { apiError } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

const TABS = [
    { key: 'pool', label: 'General Pool', scope: 'general' },
    { key: 'personal', label: 'Personal Requests', scope: 'personal', status: 'pending' },
    { key: 'accepted', label: 'Awaiting Payment', scope: 'personal', status: 'accepted' },
    { key: 'paid', label: 'Paid', scope: 'personal', status: 'paid' },
    { key: 'stitching', label: 'Stitching', scope: 'personal', status: 'stitching' },
    { key: 'shipped', label: 'Shipped', scope: 'personal', status: 'shipped' },
    { key: 'delivered', label: 'Delivered', scope: 'personal', status: 'delivered' },
    { key: 'rejected', label: 'Rejected', scope: 'personal', status: 'rejected' },
    { key: 'cancelled', label: 'Cancelled', scope: 'personal', status: 'cancelled' },
];

export default function TailorRequestsPage() {
    const [tab, setTab] = useState(TABS[1]);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        tailorRequestApi.list(tab.scope, tab.status)
            .then((d) => { if (alive) { setRows(d.stitch_requests); setError(''); } })
            .catch((e) => alive && setError(apiError(e, 'Could not load requests.')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [tab]);

    const switchTab = (t) => { setLoading(true); setTab(t); };

    return (
        <div className="container mx-auto px-4 md:px-6 py-8 max-w-6xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Stitch Requests</h1>

            <div className="flex flex-wrap gap-2 mb-6">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => switchTab(t)}
                        className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                            tab.key === t.key
                                ? 'bg-purple-600 text-white'
                                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {loading && <p className="py-10 text-center text-purple-500 animate-pulse">Loading…</p>}
            {error && <p className="py-10 text-center text-red-500">{error}</p>}
            {!loading && !error && rows.length === 0 && (
                <p className="py-16 text-center text-gray-500 dark:text-gray-400">No requests here yet.</p>
            )}

            <div className="grid gap-4">
                {rows.map((r) => (
                    <Link
                        key={r.id}
                        to={`/tailor/requests/${r.id}`}
                        className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 flex flex-wrap items-center justify-between gap-4 hover:shadow-md transition-shadow"
                    >
                        <div>
                            <p className="font-bold text-gray-900 dark:text-white">{r.name}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {r.garment_type?.name} · {r.fabric}{r.color ? ` · ${r.color}` : ''} · by {r.customer_info?.name}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                                Submitted {dateStr(r.submitted_at)} · Needed by {dateStr(r.expected_date)}
                            </p>
                        </div>
                        <div className="text-right">
                            <StatusBadge status={r.status} />
                            {r.quoted_price && <p className="font-bold text-gray-900 dark:text-white mt-1">{money(r.quoted_price)}</p>}
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}
