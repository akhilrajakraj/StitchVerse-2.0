import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { orderApi } from '../../orders/services/orderApi';
import { shopApi } from '../../designs/services/shopApi';
import { paymentApi } from '../services/paymentApi';
import { apiError } from '../../../shared/services/apiClient';
import { money } from '../../../shared/utils/format';

const input = 'w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none';

export default function PaymentPage({ kind = 'stitch_request' }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [req, setReq] = useState(null);
    const [mode, setMode] = useState('card');
    const [card, setCard] = useState({ card_number: '', card_holder: '', expiry: '', cvv: '' });
    const [errors, setErrors] = useState({});
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const load = kind === 'design_order'
            ? shopApi.order(id).then((d) => ({
                ...d.order, name: `${d.order.design.name} × ${d.order.quantity}`,
                tailor_name: d.order.tailor_name, quoted_price: d.order.total_amount,
                status: d.order.status === 'payment_pending' ? 'accepted' : d.order.status,
            }))
            : orderApi.fetchStitchRequestDetails(id).then((d) => d.stitch_request);
        load.then(setReq).catch((e) => setMsg(apiError(e)));
    }, [id, kind]);

    const set = (k) => (e) => setCard({ ...card, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setMsg(''); setErrors({});
        try {
            const data = await paymentApi.pay({ [kind === 'design_order' ? 'design_order' : 'stitch_request']: id, mode, ...(mode === 'card' ? card : {}) });
            navigate(`/customer/receipt/${data.payment.id}`, { replace: true });
        } catch (err) {
            const d = err.response?.data;
            if (d && typeof d === 'object' && !d.message && !d.detail) setErrors(Object.fromEntries(Object.entries(d).map(([k, v]) => [k, [].concat(v).join(' ')])));
            else setMsg(apiError(err, 'Payment failed.'));
        } finally { setBusy(false); }
    };

    if (!req) return <p className="py-20 text-center text-purple-500 animate-pulse">{msg || 'Loading…'}</p>;
    if (req.status !== 'accepted') {
        return <div className="py-20 text-center text-gray-600 dark:text-gray-300">This request is not awaiting payment. <Link className="text-purple-600 font-bold" to={kind === 'design_order' ? '/customer/design-orders' : `/customer/stitch-request-details/${id}`}>Back to order</Link></div>;
    }

    return (
        <div className="container mx-auto px-4 py-10 max-w-xl">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Complete payment</h1>
            <p className="text-gray-500 mb-6">{req.name} · {req.tailor_name}</p>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-300">Amount payable</span>
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">{money(req.quoted_price)}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                    {[['card', 'Card', 'ri-bank-card-line'], ['cod', 'Cash on delivery', 'ri-money-rupee-circle-line']].map(([k, l, ic]) => (
                        <button type="button" key={k} onClick={() => setMode(k)}
                            className={`p-4 rounded-xl border-2 font-bold flex items-center justify-center gap-2 ${mode === k ? 'border-purple-600 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>
                            <i className={ic}></i>{l}
                        </button>
                    ))}
                </div>

                <form onSubmit={submit} className="space-y-4" autoComplete="off">
                    {mode === 'card' && (
                        <>
                            <div><input className={input} placeholder="Card number" inputMode="numeric" maxLength={23} value={card.card_number} onChange={set('card_number')} required />
                                {errors.card_number && <p className="text-red-500 text-sm mt-1">{errors.card_number}</p>}</div>
                            <div><input className={input} placeholder="Name on card" value={card.card_holder} onChange={set('card_holder')} required />
                                {errors.card_holder && <p className="text-red-500 text-sm mt-1">{errors.card_holder}</p>}</div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><input className={input} placeholder="MM/YY" maxLength={5} value={card.expiry} onChange={set('expiry')} required />
                                    {errors.expiry && <p className="text-red-500 text-sm mt-1">{errors.expiry}</p>}</div>
                                <div><input className={input} placeholder="CVV" type="password" inputMode="numeric" maxLength={4} value={card.cvv} onChange={set('cvv')} required />
                                    {errors.cvv && <p className="text-red-500 text-sm mt-1">{errors.cvv}</p>}</div>
                            </div>
                            <p className="text-xs text-gray-400">Demo gateway: use 4242 4242 4242 4242 with any future expiry. Card details are never stored.</p>
                        </>
                    )}
                    {mode === 'cod' && <p className="text-sm text-gray-600 dark:text-gray-300">You'll pay the tailor in cash when your order is delivered.</p>}
                    {msg && <p className="text-red-500 text-sm">{msg}</p>}
                    <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">
                        {busy ? 'Processing…' : mode === 'card' ? `Pay ${money(req.quoted_price)}` : 'Confirm cash on delivery'}
                    </button>
                </form>
            </div>
        </div>
    );
}
