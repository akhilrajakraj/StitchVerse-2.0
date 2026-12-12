import { useState, useCallback } from 'react';
import { shopApi } from '../../designs/services/shopApi';
import { useAdminList } from '../hooks';
import AdminTable, { FilterTabs, ActionBtn } from '../components/AdminTable';
import FormModal from '../../../shared/components/FormModal';
import { composeReason, reasonFields } from '../../../shared/utils/formFields';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

const TABS = [['', 'All'], ['payment_pending', 'Payment pending'], ['paid', 'Paid'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];

export default function AdminDesignOrdersPage() {
    const [status, setStatus] = useState('');
    const fetcher = useCallback(() => shopApi.adminOrders(status), [status]);
    const { rows, loading, flash, runAction } = useAdminList(fetcher, 'orders');
    const [cancel, setCancel] = useState(null);

    const columns = [
        { label: 'Design', render: (o) => <><div className="font-bold">{o.design.name} × {o.quantity}</div><div className="text-gray-500">{money(o.unit_price)} each</div></> },
        { label: 'Customer', render: (o) => o.customer_name },
        { label: 'Tailor', render: (o) => o.tailor_name },
        { label: 'Total', render: (o) => <b>{money(o.total_amount)}</b> },
        { label: 'Ordered', render: (o) => dateStr(o.ordered_at) },
        { label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
        { label: 'Actions', render: (o) => ['payment_pending', 'paid'].includes(o.status) ? <ActionBtn color="red" onClick={() => setCancel(o)}>Cancel</ActionBtn> : null },
    ];

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Design Orders</h1>
            {flash && <p className="mb-4 text-red-500 text-sm">{flash}</p>}
            <FilterTabs tabs={TABS} value={status} onChange={setStatus} />
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No design orders." />}
            {cancel && (
                <FormModal title="Cancel order & notify parties" danger fields={reasonFields(['Item unavailable', 'Suspected fraud', 'Policy violation', 'Other (specify below)'], 'Reason for cancellation')}
                    message="The customer and tailor are emailed with your reason. Any payment is refunded." confirmText="Confirm cancellation"
                    onCancel={() => setCancel(null)}
                    onConfirm={async (v) => { await runAction(() => shopApi.adminCancelOrder(cancel.id, composeReason(v.preset, v.details))); setCancel(null); }} />
            )}
        </>
    );
}
