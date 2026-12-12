import { useState, useEffect, useCallback } from 'react';
import { apiError } from '../../shared/services/apiClient';

/** Loads data from `fetcher` and exposes reload + a runAction helper that shows flash messages. */
export function useAdminList(fetcher, key) {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [flash, setFlash] = useState('');
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let alive = true;
        fetcher()
            .then((d) => alive && setRows(d[key]))
            .catch((e) => alive && setFlash(apiError(e, 'Could not load data.')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [fetcher, key, tick]);

    const reload = useCallback(() => setTick((t) => t + 1), []);

    const runAction = async (fn) => {
        try { const r = await fn(); setFlash(r.message || 'Done.'); reload(); return true; }
        catch (e) { setFlash(apiError(e)); return false; }
    };

    return { rows, loading, flash, setFlash, reload, runAction };
}
