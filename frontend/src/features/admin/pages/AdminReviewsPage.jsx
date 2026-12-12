import { useState, useCallback } from 'react';
import { reviewApi } from '../../reviews/services/reviewApi';
import { useAdminList } from '../hooks';
import AdminTable, { FilterTabs, ActionBtn } from '../components/AdminTable';
import Stars from '../../reviews/components/Stars';
import StatusBadge from '../../../shared/components/StatusBadge';
import { dateStr } from '../../../shared/utils/format';

export default function AdminReviewsPage() {
    const [rating, setRating] = useState('');
    const fetcher = useCallback(() => reviewApi.adminList(rating || undefined), [rating]);
    const { rows, loading, flash, runAction } = useAdminList(fetcher, 'reviews');

    const columns = [
        { label: 'Customer', render: (r) => r.reviewer_name },
        { label: 'Tailor', render: (r) => r.tailor_name },
        { label: 'Item', render: (r) => r.item },
        { label: 'Rating', render: (r) => <Stars value={r.rating} size="text-base" /> },
        { label: 'Feedback', render: (r) => <p className="max-w-xs">{r.comment}</p> },
        { label: 'Date', render: (r) => dateStr(r.created_at) },
        { label: 'Visibility', render: (r) => <StatusBadge status={r.is_visible ? 'active' : 'removed'} /> },
        { label: 'Actions', render: (r) => r.is_visible
            ? <ActionBtn color="red" onClick={() => runAction(() => reviewApi.setVisible(r.id, false))}>Hide</ActionBtn>
            : <ActionBtn color="green" onClick={() => runAction(() => reviewApi.setVisible(r.id, true))}>Show</ActionBtn> },
    ];

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Customer Feedback</h1>
            {flash && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}
            <FilterTabs tabs={[['', 'All'], ['5', '5★'], ['4', '4★'], ['3', '3★'], ['2', '2★'], ['1', '1★']]} value={rating} onChange={setRating} />
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No feedback yet." />}
        </>
    );
}
