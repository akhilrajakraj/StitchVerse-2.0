import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { reviewApi } from '../services/reviewApi';
import { apiError } from '../../../shared/services/apiClient';
import ReviewList from '../components/ReviewList';

/** Used for both the tailor's own reviews (no param) and the public view (/:tailorId). */
export default function TailorReviewsPage() {
    const { tailorId } = useParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        (tailorId ? reviewApi.forTailor(tailorId) : reviewApi.mine()).then(setData).catch((e) => setError(apiError(e)));
    }, [tailorId]);

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!data) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;
    return (
        <div className="container mx-auto px-4 py-8 max-w-3xl">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6">{tailorId ? 'Tailor reviews' : 'My reviews'}</h1>
            <ReviewList summary={data.summary} reviews={data.reviews} />
        </div>
    );
}
