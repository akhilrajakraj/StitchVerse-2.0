import { useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useAdminList } from '../hooks';
import AdminTable, { ActionBtn } from '../components/AdminTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';
import ReasonModal from '../../../shared/components/ReasonModal';

export default function AdminDesignsPage() {
    const { rows, loading, flash, runAction } = useAdminList(adminApi.designs, 'designs');
    const [modal, setModal] = useState(null);
    const [busy, setBusy] = useState(false);

    const remove = async (reason) => {
        setBusy(true);
        const ok = await runAction(() => adminApi.designAction(modal.id, 'remove', reason));
        setBusy(false);
        if (ok) setModal(null);
    };

    const columns = [
        { label: 'Design', render: (d) => (
            <div className="flex items-center gap-3">
                {d.image ? <img src={d.image} alt="" className="w-14 h-14 rounded-lg object-cover" /> : <div className="w-14 h-14 rounded-lg bg-gray-100 dark:bg-gray-700" />}
                <div><div className="font-bold">{d.name}</div><div className="text-gray-500">{d.category}</div></div>
            </div>) },
        { label: 'Tailor', render: (d) => d.tailor_name },
        { label: 'Price', render: (d) => money(d.price) },
        { label: 'Uploaded', render: (d) => dateStr(d.created_at) },
        { label: 'Status', render: (d) => <StatusBadge status={d.is_active ? 'active' : 'removed'} /> },
        { label: 'Actions', render: (d) => d.is_active
            ? <ActionBtn color="red" onClick={() => setModal(d)}>Remove</ActionBtn>
            : <ActionBtn color="green" onClick={() => runAction(() => adminApi.designAction(d.id, 'restore'))}>Restore</ActionBtn> },
    ];

    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Manage Designs</h1>
            {flash && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No designs uploaded." />}
            {modal && <ReasonModal title={`Remove "${modal.name}"?`} label="Reason (sent to the tailor)" danger confirmText="Remove" busy={busy} onCancel={() => setModal(null)} onConfirm={remove} />}
        </>
    );
}
