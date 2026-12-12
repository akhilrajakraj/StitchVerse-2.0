import { useAdminList } from '../hooks';
import { adminApi } from '../services/adminApi';
import AdminTable from '../components/AdminTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

export default function AdminPaymentsPage() {
    const { rows, loading, flash } = useAdminList(adminApi.payments, 'payments');
    const columns = [
        { label: 'Receipt', render: (p) => <span className="font-mono">{p.receipt_no}</span> },
        { label: 'Order', render: (p) => p.request_name },
        { label: 'Customer', render: (p) => p.customer_name },
        { label: 'Tailor', render: (p) => p.tailor_name },
        { label: 'Mode', render: (p) => <span className="uppercase">{p.payment_mode}{p.card_last4 ? ` ••${p.card_last4}` : ''}</span> },
        { label: 'Amount', render: (p) => <b>{money(p.amount)}</b> },
        { label: 'Payment', render: (p) => <StatusBadge status={p.status} /> },
        { label: 'Escrow', render: (p) => <StatusBadge status={p.escrow_status} /> },
        { label: 'Date', render: (p) => dateStr(p.created_at) },
    ];
    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Payments</h1>
            {flash && <p className="mb-4 text-red-500 text-sm">{flash}</p>}
            {loading ? <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p> : <AdminTable columns={columns} rows={rows} empty="No payments yet." />}
        </>
    );
}
