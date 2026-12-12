import { apiClientGet } from './messagesApi';
import { useAdminList } from '../hooks';
import AdminTable, { ActionBtn } from '../components/AdminTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { dateStr } from '../../../shared/utils/format';
import apiClient from '../../../shared/services/apiClient';

export default function AdminMessagesPage() {
    const { rows, loading, flash, runAction } = useAdminList(apiClientGet, 'messages');
    const toggle = (m) => runAction(() => apiClient.post('/support/admin/contact/', { id: m.id, handled: !m.is_handled }).then((r) => r.data));

    const columns = [
        { label: 'From', render: (m) => <><div className="font-bold">{m.name}</div><a className="text-purple-600" href={`mailto:${m.email}`}>{m.email}</a></> },
        { label: 'Message', render: (m) => <><div className="font-bold">{m.subject}</div><p className="max-w-md text-gray-600 dark:text-gray-300 whitespace-pre-line">{m.message}</p></> },
        { label: 'Received', render: (m) => dateStr(m.created_at) },
        { label: 'Status', render: (m) => <StatusBadge status={m.is_handled ? 'approved' : 'pending'} /> },
        { label: 'Actions', render: (m) => <ActionBtn color={m.is_handled ? 'gray' : 'green'} onClick={() => toggle(m)}>{m.is_handled ? 'Reopen' : 'Mark handled'}</ActionBtn> },
    ];
    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Contact Messages</h1>
            {flash && <p className="mb-4 text-sm text-purple-600">{flash}</p>}
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No messages." />}
        </>
    );
}
