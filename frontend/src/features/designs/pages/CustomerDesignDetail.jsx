import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { shopApi } from '../services/shopApi';
import { apiError } from '../../../shared/services/apiClient';
import { money } from '../../../shared/utils/format';

export default function CustomerDesignDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [design, setDesign] = useState(null);
    const [error, setError] = useState('');
    const [active, setActive] = useState(0);
    const [qty, setQty] = useState(1);
    const [msg, setMsg] = useState('');

    useEffect(() => {
        shopApi.design(id).then((d) => setDesign(d.design)).catch((e) => setError(apiError(e, 'Design not found.')));
    }, [id]);

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!design) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    const run = async (fn, ok) => { try { await fn(); setMsg(ok); } catch (e) { setMsg(apiError(e)); } };
    const img = design.images[active]?.image;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 md:py-12">
            <div className="container mx-auto px-4 max-w-5xl">
                <Link to="/customer/designs" className="text-purple-600 font-medium"><i className="ri-arrow-left-line mr-1"></i>All designs</Link>
                <div className="grid md:grid-cols-2 gap-8 mt-6">
                    <div>
                        <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                            {img ? <img src={img} alt={design.name} className="w-full h-full object-cover object-top" />
                                : <div className="w-full h-full flex items-center justify-center text-gray-400"><i className="ri-image-line text-5xl"></i></div>}
                        </div>
                        {design.images.length > 1 && (
                            <div className="flex gap-2 mt-3">
                                {design.images.map((im, i) => (
                                    <button key={im.id} onClick={() => setActive(i)} className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${i === active ? 'border-purple-600' : 'border-transparent'}`}>
                                        <img src={im.image} alt="" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div>
                        <p className="text-xs uppercase font-semibold text-gray-500">{design.category?.name}</p>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{design.name}</h1>
                        <p className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-3">{money(design.price)}</p>
                        <p className="text-gray-600 dark:text-gray-300 mt-4 whitespace-pre-line">{design.description}</p>
                        <p className="mt-4 text-sm text-gray-500">By <b className="text-gray-800 dark:text-gray-200">{design.tailor_name}</b>{design.tailor_city ? ` · ${design.tailor_city}` : ''} · ★ {Number(design.tailor_rating).toFixed(1)} · <Link to={`/customer/tailors/${design.tailor_id}/reviews`} className="text-purple-600 font-medium">Reviews</Link></p>

                        <div className="flex items-center gap-3 mt-6">
                            <label className="text-sm text-gray-600 dark:text-gray-300">Qty</label>
                            <input type="number" min="1" max="20" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                                className="w-20 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                        </div>
                        <div className="flex flex-wrap gap-3 mt-5">
                            <button onClick={() => run(async () => { await shopApi.addToCart(design.id, qty); setDesign({ ...design, in_cart: true }); }, 'Added to cart.')}
                                className="px-6 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700">Add to cart</button>
                            <button onClick={async () => { try { await shopApi.addToCart(design.id, qty); navigate('/customer/cart'); } catch (e) { setMsg(apiError(e)); } }}
                                className="px-6 py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700">Buy now</button>
                            <button onClick={() => run(async () => {
                                await (design.in_wishlist ? shopApi.removeWishlist(design.id) : shopApi.addWishlist(design.id));
                                setDesign({ ...design, in_wishlist: !design.in_wishlist });
                            }, design.in_wishlist ? 'Removed from wishlist.' : 'Saved to wishlist.')}
                                className="px-4 py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                                <i className={design.in_wishlist ? 'ri-heart-fill text-red-500' : 'ri-heart-line'}></i>
                            </button>
                            <Link to={`/customer/designs/${design.id}/customize`} className="px-6 py-3 rounded-xl font-bold border border-purple-600 text-purple-600">Request customization</Link>
                        </div>
                        {msg && <p className="mt-3 text-sm text-purple-600 dark:text-purple-300">{msg}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}
