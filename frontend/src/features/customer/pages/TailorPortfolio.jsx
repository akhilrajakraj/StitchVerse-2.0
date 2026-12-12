import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import apiClient, { apiError } from '../../../shared/services/apiClient';
import { shopApi } from '../../designs/services/shopApi';
import { reviewApi } from '../../reviews/services/reviewApi';
import CustomerDesignCard from '../../designs/components/CustomerDesignCard';
import ReviewList from '../../reviews/components/ReviewList';

/** Customer-facing tailor page: profile, designs, reviews. Route param is the tailor's USER id. */
export default function TailorPortfolio() {
    const { tailorId } = useParams();
    const navigate = useNavigate();
    const [tailor, setTailor] = useState(null);
    const [designs, setDesigns] = useState([]);
    const [reviews, setReviews] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        Promise.all([
            apiClient.get(`/tailors/detail/${tailorId}/`).then((r) => r.data.data),
            shopApi.browse({ tailor: tailorId }).then((d) => d.designs),
            reviewApi.forTailor(tailorId),
        ]).then(([t, d, r]) => { if (alive) { setTailor(t); setDesigns(d); setReviews(r); } })
            .catch((e) => alive && setError(apiError(e, 'Tailor not found.')));
        return () => { alive = false; };
    }, [tailorId]);

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!tailor) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 flex flex-wrap gap-6 items-center justify-between">
                <div>
                    <Link to="/customer/explore-tailors" className="text-purple-600 text-sm font-medium"><i className="ri-arrow-left-line"></i> All tailors</Link>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{tailor.full_name}</h1>
                    <p className="text-gray-500">{tailor.specialisation} · {tailor.address?.city}, {tailor.address?.district}</p>
                    <p className="text-gray-700 dark:text-gray-300 mt-2 max-w-xl">{tailor.bio || 'No studio biography provided yet.'}</p>
                    <p className="mt-2 text-sm text-gray-500">★ {Number(tailor.average_rating).toFixed(1)} · {tailor.total_orders} orders completed</p>
                </div>
                <button onClick={() => navigate('/customer/new-stitch-request', { state: { tailorId: tailor.user.id } })}
                    className="px-6 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700">Request custom stitch</button>
            </div>

            <section>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Designs</h2>
                {designs.length === 0 ? <p className="text-gray-500">No designs uploaded yet.</p> : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                        {designs.map((d) => <CustomerDesignCard key={d.id} design={d} onViewDetails={(x) => navigate(`/customer/designs/${x.id}`)} />)}
                    </div>
                )}
            </section>

            <section>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Reviews</h2>
                <ReviewList summary={reviews.summary} reviews={reviews.reviews} />
            </section>
        </div>
    );
}
