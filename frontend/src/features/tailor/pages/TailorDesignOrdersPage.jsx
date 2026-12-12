import { useEffect, useState } from 'react';
import { shopApi } from '../../designs/services/shopApi';
import { apiError } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

const TABS = [['', 'All'], ['payment_pending', 'Awaiting payment'], ['paid', 'To ship'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];

export default function TailorDesignOrdersPage() {
    const [status, setStatus] = useState('');
    const [orders, setOrders] = useState(null);
    const [msg, setMsg] = useState('');
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let alive = true;
        shopApi.tailorOrders(status).then((d) => alive && setOrders(d.orders)).catch((e) => alive && setMsg(apiError(e)));
        return () => { alive = false; };
    }, [status, tick]);

    const ship = async (id) => {
        try { const r = await shopApi.shipOrder(id); setMsg(r.message); setTick((t) => t + 1); }
        catch (e) { setMsg(apiError(e)); }
    };

    return (
        <div className="container mx-auto px-4 md:px-6 py-8 max-w-5xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">Design Orders</h1>
            <div className="flex flex-wrap gap-2 mb-6">
                {TABS.map(([k, l]) => (
                    <button key={k} onClick={() => { setOrders(null); setStatus(k); }}
                        className={`px-4 py-2 rounded-full text-sm font-bold ${status === k ? 'bg-purple-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}>{l}</button>
                ))}
            </div>
            {msg && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{msg}</div>}
            {!orders && <p className="py-10 text-center text-purple-500 animate-pulse">Loading…</p>}
            {orders?.length === 0 && <p className="py-16 text-center text-gray-500">No orders here.</p>}
            <div className="space-y-4">
                {orders?.map((o) => (
                    <div key={o.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 flex flex-wrap gap-4 items-center">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 shrink-0">
                            {o.design.image && <img src={o.design.image} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <p className="font-bold text-gray-900 dark:text-white">{o.design.name} × {o.quantity}</p>
                            <p className="text-sm text-gray-500">{o.customer_name} · {dateStr(o.ordered_at)}</p>
                            {o.delivery_address && <p className="text-sm text-gray-500">Ship to: {o.delivery_address}{o.customer_phone ? ` · ${o.customer_phone}` : ''}</p>}
                            {o.payment_mode === 'cod' && o.status !== 'delivered' && <p className="text-xs text-orange-600 font-bold">Cash on delivery — collect {money(o.total_amount)}</p>}
                        </div>
                        <div className="text-right">
                            <StatusBadge status={o.status} />
                            <p className="font-bold text-gray-900 dark:text-white mt-1">{money(o.total_amount)}</p>
                        </div>
                        {o.status === 'paid' && <button onClick={() => ship(o.id)} className="px-5 py-2 rounded-lg font-bold text-white bg-purple-600 hover:bg-purple-700">Mark shipped</button>}
                    </div>
                ))}
            </div>
        </div>
    );
}
