import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { shopApi } from '../../designs/services/shopApi';
import CustomerDesignCard from '../../designs/components/CustomerDesignCard';
import { apiError } from '../../../shared/services/apiClient';

export default function CustomerWishlist() {
    const navigate = useNavigate();
    const [designs, setDesigns] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => { shopApi.wishlist().then((d) => setDesigns(d.designs)).catch((e) => setError(apiError(e))); }, []);

    const remove = async (d) => {
        await shopApi.removeWishlist(d.id);
        setDesigns((l) => l.filter((x) => x.id !== d.id));
    };
    const add = async (d) => {
        await shopApi.addToCart(d.id, 1);
        setDesigns((l) => l.map((x) => (x.id === d.id ? { ...x, in_cart: true } : x)));
    };

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!designs) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">My Wishlist</h1>
            {designs.length === 0 ? <p className="text-center py-16 text-gray-500">Nothing saved yet.</p> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {designs.map((d) => <CustomerDesignCard key={d.id} design={d} onViewDetails={(x) => navigate(`/customer/designs/${x.id}`)} onToggleWishlist={remove} onAddToCart={add} />)}
                </div>
            )}
        </div>
    );
}
