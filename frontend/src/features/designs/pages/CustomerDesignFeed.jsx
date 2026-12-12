import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDesigns } from '../hooks/useDesigns';
import { shopApi } from '../services/shopApi';
import CustomerDesignCard from '../components/CustomerDesignCard';

const field = 'px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500';

export default function CustomerDesignFeed() {
    const navigate = useNavigate();
    const [filters, setFilters] = useState({ q: '', category: '', sort: '' });
    const [search, setSearch] = useState('');
    const [categories, setCategories] = useState([]);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        shopApi.categories().then(setCategories).catch(() => setCategories([]));
    }, []);

    // debounce the search box
    useEffect(() => {
        const t = setTimeout(() => setFilters((f) => ({ ...f, q: search })), 350);
        return () => clearTimeout(t);
    }, [search]);

    const { designs, isLoadingDesigns, designError, toggleWishlist, addToCart } = useDesigns(filters);

    const handleAdd = async (d) => {
        try { await addToCart(d); setNotice(`"${d.name}" added to your cart.`); }
        catch { setNotice('Could not add to cart.'); }
        setTimeout(() => setNotice(''), 2500);
    };

    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">Explore Tailor Designs</h1>

            <div className="flex flex-wrap gap-3 mb-8">
                <input className={`${field} flex-1 min-w-[200px]`} placeholder="Search designs or tailors…" value={search} onChange={(e) => setSearch(e.target.value)} />
                <select className={field} value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select className={field} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                    <option value="">Newest</option>
                    <option value="price_asc">Price: low to high</option>
                    <option value="price_desc">Price: high to low</option>
                </select>
            </div>

            {notice && <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-5 py-3 rounded-xl shadow-lg text-sm">{notice}</div>}
            {isLoadingDesigns && <div className="text-center mt-10 text-purple-500 animate-pulse">Loading beautiful designs…</div>}
            {designError && <div className="text-red-500 text-center mt-10">{designError}</div>}

            {!isLoadingDesigns && !designError && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {designs.length > 0 ? designs.map((d) => (
                        <CustomerDesignCard key={d.id} design={d}
                            onViewDetails={(x) => navigate(`/customer/designs/${x.id}`)}
                            onToggleWishlist={toggleWishlist} onAddToCart={handleAdd} />
                    )) : <p className="col-span-full text-center text-gray-500">No designs found.</p>}
                </div>
            )}
        </div>
    );
}
