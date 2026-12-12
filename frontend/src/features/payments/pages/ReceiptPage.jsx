import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { paymentApi } from '../services/paymentApi';
import { apiError } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

export default function ReceiptPage() {
    const { paymentId } = useParams();
    const [p, setP] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        paymentApi.receipt(paymentId).then((d) => setP(d.payment)).catch((e) => setError(apiError(e)));
    }, [paymentId]);

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!p) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    const rows = [
        ['Receipt no.', p.receipt_no], ['Date', dateStr(p.paid_at || p.created_at)], ['Order', p.request_name],
        ['Customer', p.customer_name], ['Tailor', p.tailor_name],
        ['Payment method', p.payment_mode === 'card' ? `Card ending ${p.card_last4}` : 'Cash on delivery'],
    ];
    return (
        <div className="container mx-auto px-4 py-10 max-w-lg">
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-8 print:shadow-none">
                <div className="text-center mb-6">
                    <i className="ri-checkbox-circle-fill text-5xl text-emerald-500"></i>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{p.payment_mode === 'cod' ? 'Order confirmed' : 'Payment successful'}</h1>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{money(p.amount)}</p>
                    <div className="mt-2"><StatusBadge status={p.status} /></div>
                </div>
                <dl className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
                    {rows.map(([k, v]) => (
                        <div key={k} className="flex justify-between py-3"><dt className="text-gray-500">{k}</dt><dd className="font-medium text-gray-900 dark:text-white">{v}</dd></div>
                    ))}
                </dl>
                <div className="flex gap-3 mt-6 print:hidden">
                    <button onClick={() => window.print()} className="flex-1 py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">Print</button>
                    <Link to={p.order_kind === 'design_order' ? '/customer/design-orders' : `/customer/stitch-request-details/${p.request_id}`} className="flex-1 py-3 rounded-xl font-bold text-center text-white bg-purple-600 hover:bg-purple-700">View order</Link>
                </div>
            </div>
        </div>
    );
}
