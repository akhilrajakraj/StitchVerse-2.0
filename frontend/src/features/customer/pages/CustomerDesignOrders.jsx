import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReviewForm from '../../reviews/components/ReviewForm';
import { shopApi } from '../../designs/services/shopApi';
import { apiError } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

export default function CustomerDesignOrders() {
    const { state } = useLocation();
    const [orders, setOrders] = useState(null);
    const [msg, setMsg] = useState(state?.placed ? `Order placed (${state.placed}). Please complete payment below.` : '');
    const [tick, setTick] = useState(0);
    const [filter, setFilter] = useState('');

    useEffect(() => {
        let alive = true;
        shopApi.myOrders().then((d) => alive && setOrders(d.orders)).catch((e) => alive && setMsg(apiError(e)));
        return () => { alive = false; };
    }, [tick]);

    const act = async (fn) => {
        try { const r = await fn(); setMsg(r.message); setTick((t) => t + 1); } catch (e) { setMsg(apiError(e)); }
    };

    if (!orders) return <p className="py-20 text-center text-purple-500 animate-pulse">{msg || 'Loading…'}</p>;
    const btn = 'px-4 py-2 rounded-lg text-sm font-bold text-white';
    const shown = filter ? orders.filter((o) => o.status === filter) : orders;
    const TABS = [['', 'All'], ['payment_pending', 'Pending payment'], ['paid', 'Paid'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">My Design Orders</h1>
            <p className="text-gray-500 -mt-4 mb-4">Track all your purchased designs and their shipping status.</p>
            <div className="flex flex-wrap gap-2 mb-6">
                {TABS.map(([k, l]) => (
                    <button key={k} onClick={() => setFilter(k)} className={`px-4 py-2 rounded-full text-sm font-bold ${filter === k ? 'bg-purple-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}>{l}</button>
                ))}
            </div>
            {msg && <div className="mb-4 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{msg}</div>}
            {orders.length === 0 && <p className="text-center py-16 text-gray-500">No orders yet. <Link to="/customer/designs" className="text-purple-600 font-bold">Browse designs</Link></p>}
            <div className="space-y-4">
                {shown.map((o) => (
                    <div key={o.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 flex flex-wrap gap-4 items-center">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 shrink-0">
                            {o.design.image && <img src={o.design.image} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="flex-1 min-w-[180px]">
                            <p className="font-bold text-gray-900 dark:text-white">{o.design.name} × {o.quantity}</p>
                            <p className="text-sm text-gray-500">by {o.tailor_name} · ordered {dateStr(o.ordered_at)}</p>
                            {o.tracking_number && <p className="text-sm text-purple-600"><i className="ri-truck-line mr-1"></i>{o.shipping_provider} · Tracking no. {o.tracking_number}</p>}
                        </div>
                        <div className="text-right">
                            <StatusBadge status={o.status} />
                            <p className="font-bold text-gray-900 dark:text-white mt-1">{money(o.total_amount)}</p>
                        </div>
                        {o.status === 'delivered' && !o.has_review && (
                            <div className="w-full"><ReviewForm payload={{ design_order: o.id }} onDone={() => { setMsg('Thanks for your review!'); setTick((t) => t + 1); }} /></div>
                        )}
                        <div className="flex gap-2 w-full justify-end">
                            {o.status === 'payment_pending' && <>
                                <Link to={`/customer/pay-order/${o.id}`} className={`${btn} bg-emerald-600 hover:bg-emerald-700`}>Pay now</Link>
                                <button onClick={() => act(() => shopApi.cancelOrder(o.id))} className={`${btn} bg-red-600 hover:bg-red-700`}>Cancel</button>
                            </>}
                            {o.status === 'shipped' && <button onClick={() => act(() => shopApi.confirmDelivery(o.id))} className={`${btn} bg-emerald-600 hover:bg-emerald-700`}>I received it</button>}
                            {o.payment_id && <Link to={`/customer/receipt/${o.payment_id}`} className={`${btn} bg-gray-700 hover:bg-gray-800`}>Receipt</Link>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
