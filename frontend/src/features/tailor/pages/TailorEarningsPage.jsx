import { useEffect, useState } from 'react';
import { tailorRequestApi } from '../services/tailorRequestApi';
import { apiError } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

export default function TailorEarningsPage() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        tailorRequestApi.earnings().then(setData).catch((e) => setError(apiError(e)));
    }, []);

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!data) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    return (
        <div className="container mx-auto px-4 md:px-6 py-8 max-w-5xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Earnings</h1>
            <div className="grid sm:grid-cols-3 gap-4 mb-8">
                {[['Released to you', data.summary.released], ['Held in escrow', data.summary.in_escrow]].map(([l, v]) => (
                    <div key={l} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5">
                        <p className="text-sm text-gray-500">{l}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{money(v)}</p>
                    </div>
                ))}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5">
                    <p className="text-sm text-gray-500">Payments</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.summary.count}</p>
                </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 text-xs uppercase">
                        <tr><th className="p-4">Receipt</th><th className="p-4">Request</th><th className="p-4">Customer</th><th className="p-4">Mode</th><th className="p-4">Amount</th><th className="p-4">Payment</th><th className="p-4">Escrow</th><th className="p-4">Date</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-900 dark:text-gray-200">
                        {data.payments.length === 0 && <tr><td colSpan="8" className="p-8 text-center text-gray-500">No payments yet.</td></tr>}
                        {data.payments.map((p) => (
                            <tr key={p.id}>
                                <td className="p-4 font-mono">{p.receipt_no}</td><td className="p-4">{p.request_name}</td><td className="p-4">{p.customer_name}</td>
                                <td className="p-4 uppercase">{p.payment_mode}</td><td className="p-4 font-bold">{money(p.amount)}</td>
                                <td className="p-4"><StatusBadge status={p.status} /></td><td className="p-4"><StatusBadge status={p.escrow_status} /></td>
                                <td className="p-4">{dateStr(p.created_at)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
