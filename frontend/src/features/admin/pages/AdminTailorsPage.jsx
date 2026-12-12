import { useState, useCallback } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminList } from '../hooks';
import AdminTable, { FilterTabs, ActionBtn } from '../components/AdminTable';
import { Link } from 'react-router-dom';
import StatusBadge from '../../../shared/components/StatusBadge';
import { dateStr } from '../../../shared/utils/format';
import ReasonModal from '../../../shared/components/ReasonModal';

const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['removed', 'Removed']];

export default function AdminTailorsPage() {
    const [status, setStatus] = useState('pending');
    const [modal, setModal] = useState(null); // { tailor, action }
    const [busy, setBusy] = useState(false);
    const fetcher = useCallback(() => adminApi.tailors(status), [status]);
    const { rows, loading, flash, runAction } = useAdminList(fetcher, 'tailors');

    const submit = async (reason) => {
        setBusy(true);
        const ok = await runAction(() => adminApi.tailorAction(modal.tailor.id, modal.action, reason));
        setBusy(false);
        if (ok) setModal(null);
    };

    const columns = [
        { label: 'Tailor', render: (t) => <><Link to={`/admin/tailors/${t.id}`} className="font-bold text-purple-600 hover:underline">{t.full_name}</Link><div className="text-gray-500">{t.email}</div><div className="text-gray-500">{t.phone}</div></> },
        { label: 'Location', render: (t) => [t.address.city, t.address.district].filter(Boolean).join(', ') },
        { label: 'Specialisation', render: (t) => t.specialisation },
        { label: 'Qualification', render: (t) => <span className="capitalize">{t.qualification.replace(/_/g, ' ')}</span> },
        { label: 'Applied', render: (t) => dateStr(t.applied_at) },
        { label: 'Status', render: (t) => <StatusBadge status={t.approval_status} /> },
        { label: 'Actions', render: (t) => (
            <div className="flex gap-2">
                {t.approval_status === 'pending' && <><ActionBtn color="green" onClick={() => setModal({ tailor: t, action: 'approve' })}>Approve</ActionBtn><ActionBtn color="red" onClick={() => setModal({ tailor: t, action: 'reject' })}>Reject</ActionBtn></>}
                {t.approval_status === 'approved' && <ActionBtn color="red" onClick={() => setModal({ tailor: t, action: 'remove' })}>Remove</ActionBtn>}
                {['removed', 'rejected'].includes(t.approval_status) && <ActionBtn color="green" onClick={() => setModal({ tailor: t, action: 'restore' })}>{t.approval_status === 'rejected' ? 'Approve' : 'Restore'}</ActionBtn>}
            </div>) },
    ];

    const needsReason = modal && ['reject', 'remove'].includes(modal.action);

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Manage Tailors</h1>
            {flash && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}
            <FilterTabs tabs={TABS} value={status} onChange={setStatus} />
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty={`No ${status} tailors.`} />}
            {modal && (
                <ReasonModal
                    title={`${modal.action[0].toUpperCase() + modal.action.slice(1)} ${modal.tailor.full_name}?`}
                    message={needsReason ? 'The tailor will be emailed this reason.' : 'The tailor will be notified by email.'}
                    label={needsReason ? 'Reason' : undefined}
                    danger={needsReason} confirmText="Confirm" busy={busy}
                    onCancel={() => setModal(null)} onConfirm={submit}
                />
            )}
        </>
    );
}
