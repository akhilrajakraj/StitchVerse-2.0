import { useState, useEffect, useCallback } from 'react';
import { orderApi } from '../services/orderApi';

export function useStitchReqDetail(requestId) {
    const [requestData, setRequestData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        if (!requestId) return undefined;
        let alive = true;
        orderApi.fetchStitchRequestDetails(requestId)
            .then((data) => { if (alive && data.success) setRequestData(data.stitch_request); })
            .catch(() => alive && setError('Failed to load details.'))
            .finally(() => alive && setIsLoading(false));
        return () => { alive = false; };
    }, [requestId, tick]);

    const reload = useCallback(() => setTick((t) => t + 1), []);

    return { requestData, isLoading, error, reload };
}
