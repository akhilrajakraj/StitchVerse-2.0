import { useState, useCallback } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminList } from '../hooks';
import AdminTable, { FilterTabs, ActionBtn } from '../components/AdminTable';
import FormModal from '../../../shared/components/FormModal';
import { composeReason, reasonFields } from '../../../shared/utils/formFields';
import MessageModal from '../../../shared/components/MessageModal';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

const TABS = [['', 'All'], ['pending', 'Pending'], ['accepted', 'Awaiting payment'], ['paid', 'Paid'], ['stitching', 'Stitching'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled']];

export default function AdminRequestsPage() {
    const [status, setStatus] = useState('');
    const [msg, setMsg] = useState(null); // { id, to }
    const [sent, setSent] = useState('');
    const fetcher = useCallback(() => adminApi.requests(status), [status]);
    const { rows, loading, flash, runAction } = useAdminList(fetcher, 'stitch_requests');
    const [cancel, setCancel] = useState(null);

    const columns = [
        { label: 'Request', render: (r) => <><div className="font-bold">{r.name}</div><div className="text-gray-500">{r.garment_type?.name} · {r.fabric}</div></> },
        { label: 'Customer', render: (r) => r.customer_info?.name },
        { label: 'Tailor', render: (r) => r.tailor_name || <span className="text-gray-400">General pool</span> },
        { label: 'Price', render: (r) => (r.quoted_price ? money(r.quoted_price) : '—') },
        { label: 'Submitted', render: (r) => dateStr(r.submitted_at) },
        { label: 'Needed by', render: (r) => dateStr(r.expected_date) },
        { label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        { label: 'Actions', render: (r) => (
            <div className="flex gap-2">
                <ActionBtn color="purple" onClick={() => setMsg({ id: r.id, to: 'customer' })}>Email customer</ActionBtn>
                {['pending', 'accepted', 'paid', 'stitching', 'shipped'].includes(r.status) && <ActionBtn color="red" onClick={() => setCancel(r)}>Cancel</ActionBtn>}
                {r.tailor_name && <ActionBtn color="gray" onClick={() => setMsg({ id: r.id, to: 'tailor' })}>Email tailor</ActionBtn>}
            </div>
        ) },
    ];

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">All Stitch Requests</h1>
            {flash && <p className="mb-4 text-red-500 text-sm">{flash}</p>}
            {sent && <p className="mb-4 text-green-600 text-sm">{sent}</p>}
            <FilterTabs tabs={TABS} value={status} onChange={setStatus} />
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No requests." />}
            {cancel && (
                <FormModal title="Cancel request & notify parties" danger fields={reasonFields(['Customer is unreachable', 'Tailor is unavailable', 'Policy violation', 'Other (specify below)'], 'Reason for cancellation')}
                    message="The customer and tailor are emailed with your reason. Any payment is refunded." confirmText="Confirm cancellation"
                    onCancel={() => setCancel(null)}
                    onConfirm={async (v) => { await runAction(() => adminApi.cancelRequest(cancel.id, composeReason(v.preset, v.details))); setCancel(null); }} />
            )}
            {msg && <MessageModal requestId={msg.id} to={msg.to} recipientLabel={msg.to} onClose={() => setMsg(null)} onSent={setSent} />}
        </>
    );
}
