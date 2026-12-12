import { useState, useCallback } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminList } from '../hooks';
import AdminTable, { FilterTabs, ActionBtn } from '../components/AdminTable';
import { Link } from 'react-router-dom';
import StatusBadge from '../../../shared/components/StatusBadge';
import { dateStr } from '../../../shared/utils/format';
import ReasonModal from '../../../shared/components/ReasonModal';

export default function AdminCustomersPage() {
    const [status, setStatus] = useState('active');
    const [modal, setModal] = useState(null);
    const [busy, setBusy] = useState(false);
    const fetcher = useCallback(() => adminApi.customers(status), [status]);
    const { rows, loading, flash, runAction } = useAdminList(fetcher, 'customers');

    const submit = async (reason) => {
        setBusy(true);
        const ok = await runAction(() => adminApi.customerAction(modal.customer.id, modal.action, reason));
        setBusy(false);
        if (ok) setModal(null);
    };

    const columns = [
        { label: 'Customer', render: (c) => <><Link to={`/admin/customers/${c.id}`} className="font-bold text-purple-600 hover:underline">{c.full_name}</Link><div className="text-gray-500">{c.email}</div><div className="text-gray-500">{c.phone}</div></> },
        { label: 'Location', render: (c) => [c.address.city, c.address.district].filter(Boolean).join(', ') },
        { label: 'Requests', render: (c) => c.request_count },
        { label: 'Joined', render: (c) => dateStr(c.joined_at) },
        { label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
        { label: 'Actions', render: (c) => c.status === 'removed'
            ? <ActionBtn color="green" onClick={() => setModal({ customer: c, action: 'restore' })}>Restore</ActionBtn>
            : <ActionBtn color="red" onClick={() => setModal({ customer: c, action: 'remove' })}>Remove</ActionBtn> },
    ];

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Manage Customers</h1>
            {flash && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}
            <FilterTabs tabs={[['active', 'Active'], ['removed', 'Removed']]} value={status} onChange={setStatus} />
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty={`No ${status} customers.`} />}
            {modal && (
                <ReasonModal
                    title={`${modal.action === 'remove' ? 'Remove' : 'Restore'} ${modal.customer.full_name}?`}
                    label={modal.action === 'remove' ? 'Reason (emailed to the customer)' : undefined}
                    danger={modal.action === 'remove'} confirmText="Confirm" busy={busy}
                    onCancel={() => setModal(null)} onConfirm={submit}
                />
            )}
        </>
    );
}
