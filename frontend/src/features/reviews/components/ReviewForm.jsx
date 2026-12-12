import { useState } from 'react';
import { reviewApi } from '../services/reviewApi';
import { apiError } from '../../../shared/services/apiClient';
import Stars from './Stars';

/** payload: { stitch_request: id } or { design_order: id } */
export default function ReviewForm({ payload, onDone }) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (!rating) { setMsg('Please choose a star rating.'); return; }
        setBusy(true); setMsg('');
        try { await reviewApi.create({ ...payload, rating, comment }); onDone(); }
        catch (err) { setMsg(apiError(err)); setBusy(false); }
    };

    return (
        <form onSubmit={submit} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 space-y-3">
            <h3 className="font-bold text-gray-900 dark:text-white">How was your experience?</h3>
            <Stars value={rating} onChange={setRating} size="text-3xl" />
            <textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Tell others about the fit, quality and service…"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500" />
            {msg && <p className="text-red-500 text-sm">{msg}</p>}
            <button disabled={busy} className="px-6 py-2.5 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Submitting…' : 'Submit review'}</button>
        </form>
    );
}
