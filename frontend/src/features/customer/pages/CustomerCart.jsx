import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { shopApi } from '../../designs/services/shopApi';

import { apiError } from '../../../shared/services/apiClient';
import { money, coverOf } from '../../../shared/utils/format';

export default function CustomerCart() {
    const navigate = useNavigate();
    const [cart, setCart] = useState(null);
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => { shopApi.cart().then(setCart).catch((e) => setMsg(apiError(e))); }, []);

    const act = async (fn) => {
        setMsg('');
        try { setCart(await fn()); } catch (e) { setMsg(apiError(e)); }
    };

    const checkout = async () => {
        setBusy(true); setMsg('');
        try {
            const r = await shopApi.checkout();
            navigate('/customer/design-orders', { state: { placed: r.orders.length, skipped: r.skipped } });
        } catch (e) { setMsg(apiError(e)); setBusy(false); }
    };

    if (!cart) return <p className="py-20 text-center text-purple-500 animate-pulse">{msg || 'Loading…'}</p>;

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">My Cart</h1>
            {msg && <p className="mb-4 text-red-500 text-sm">{msg}</p>}
            {cart.items.length === 0 ? (
                <div className="text-center py-16 text-gray-500">Your cart is empty. <Link to="/customer/designs" className="text-purple-600 font-bold">Browse designs</Link></div>
            ) : (
                <>
                    <div className="space-y-4">
                        {cart.items.map(({ design, quantity, line_total }) => (
                            <div key={design.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex gap-4 items-center">
                                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 shrink-0">
                                    {coverOf(design) && <img src={coverOf(design)} alt="" className="w-full h-full object-cover" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <Link to={`/customer/designs/${design.id}`} className="font-bold text-gray-900 dark:text-white hover:underline">{design.name}</Link>
                                    <p className="text-sm text-gray-500">by {design.tailor_name} · {money(design.price)} each</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100" disabled={quantity <= 1} onClick={() => act(() => shopApi.setQuantity(design.id, quantity - 1))}>−</button>
                                    <span className="w-6 text-center font-bold text-gray-900 dark:text-white">{quantity}</span>
                                    <button className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100" disabled={quantity >= 20} onClick={() => act(() => shopApi.setQuantity(design.id, quantity + 1))}>+</button>
                                </div>
                                <p className="w-24 text-right font-bold text-gray-900 dark:text-white">{money(line_total)}</p>
                                <button title="Remove" className="text-red-500 p-2" onClick={() => act(() => shopApi.removeFromCart(design.id))}><i className="ri-delete-bin-line"></i></button>
                            </div>
                        ))}
                    </div>
                    <div className="mt-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 flex flex-wrap items-center justify-between gap-4">
                        <div><p className="text-sm text-gray-500">Total ({cart.count} items)</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{money(cart.total)}</p></div>
                        <button disabled={busy} onClick={checkout} className="px-8 py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60">{busy ? 'Placing order…' : 'Place order'}</button>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">Orders are delivered to the address in your profile. You'll pay on the next screen.</p>
                </>
            )}
        </div>
    );
}
