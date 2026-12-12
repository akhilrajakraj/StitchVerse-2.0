import { useState, useEffect, useCallback } from 'react';
import { shopApi } from '../services/shopApi';
import { apiError } from '../../../shared/services/apiClient';

/**
 * Catalogue hook. `filters` = { q, category, sort, min_price, max_price, tailor }.
 * Also exposes optimistic wishlist / cart helpers so cards update instantly.
 */
export function useDesigns(filters = {}) {
    const [designs, setDesigns] = useState([]);
    const [isLoadingDesigns, setLoading] = useState(true);
    const [designError, setError] = useState(null);

    const key = JSON.stringify(filters);

    useEffect(() => {
        let alive = true;
        const params = Object.fromEntries(Object.entries(JSON.parse(key)).filter(([, v]) => v !== '' && v != null));
        shopApi.browse(params)
            .then((d) => { if (alive) { setDesigns(d.designs); setError(null); } })
            .catch((e) => alive && setError(apiError(e, 'Failed to load designs.')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [key]);

    const patch = useCallback((id, changes) =>
        setDesigns((list) => list.map((d) => (d.id === id ? { ...d, ...changes } : d))), []);

    const toggleWishlist = useCallback(async (design) => {
        const next = !design.in_wishlist;
        patch(design.id, { in_wishlist: next });
        try { await (next ? shopApi.addWishlist(design.id) : shopApi.removeWishlist(design.id)); }
        catch { patch(design.id, { in_wishlist: !next }); }
    }, [patch]);

    const addToCart = useCallback(async (design, qty = 1) => {
        await shopApi.addToCart(design.id, qty);
        patch(design.id, { in_cart: true });
    }, [patch]);

    return { designs, isLoadingDesigns, designError, toggleWishlist, addToCart };
}
