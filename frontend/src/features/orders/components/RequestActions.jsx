import { useState } from 'react';
import { Link } from 'react-router-dom';
import { paymentApi } from '../../payments/services/paymentApi';
import { apiError } from '../../../shared/services/apiClient';
import ReasonModal from '../../../shared/components/ReasonModal';
import ReviewForm from '../../reviews/components/ReviewForm';
import RequestTimeline from '../../../shared/components/RequestTimeline';
import { money } from '../../../shared/utils/format';

/** Customer actions + progress timeline shown under the request details. */
export default function RequestActions({ data, onChanged }) {
    const [modal, setModal] = useState(false);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState('');

    const run = async (fn) => {
        setBusy(true); setMsg('');
        try { await fn(); setModal(false); await onChanged(); }
        catch (e) { setMsg(apiError(e)); }
        finally { setBusy(false); }
    };

    const rejected = [...(data.status_logs || [])].reverse().find((l) => l.to_status === 'rejected');
    const btn = 'px-6 py-3 rounded-xl font-bold text-white';

    return (
        <div className="mt-6 space-y-6">
            {data.status === 'accepted' && (
                <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-800 dark:text-purple-200 text-sm">
                    {data.tailor_name || 'The tailor'} accepted your request for <b>{money(data.quoted_price)}</b>. Pay to start stitching.
                </div>
            )}
            {data.status === 'rejected' && rejected && (
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 text-sm"><b>Rejected:</b> {rejected.note}</div>
            )}
            {msg && <p className="text-red-500 text-sm">{msg}</p>}

            <div className="flex flex-wrap gap-3">
                {data.status === 'accepted' && <Link to={`/customer/pay/${data.id}`} className={`${btn} bg-emerald-600 hover:bg-emerald-700`}>Pay {money(data.quoted_price)}</Link>}
                {data.status === 'shipped' && <button disabled={busy} onClick={() => run(() => paymentApi.confirmDelivery(data.id))} className={`${btn} bg-emerald-600 hover:bg-emerald-700`}>I received my order</button>}
                {data.payment_id && <Link to={`/customer/receipt/${data.payment_id}`} className={`${btn} bg-gray-700 hover:bg-gray-800`}>View receipt</Link>}
                {['pending', 'accepted'].includes(data.status) && <button onClick={() => setModal(true)} className={`${btn} bg-red-600 hover:bg-red-700`}>Cancel request</button>}
            </div>

            {data.status === 'delivered' && data.tailor && !data.has_review && (
                <ReviewForm payload={{ stitch_request: data.id }} onDone={onChanged} />
            )}
            {data.has_review && <p className="text-sm text-emerald-600 font-medium">✓ Thanks — you've reviewed this order.</p>}

            <RequestTimeline logs={data.status_logs} />

            {modal && (
                <ReasonModal title="Cancel this request?" message="This cannot be undone." label="Reason (optional)" required={false}
                    danger confirmText="Cancel request" busy={busy} onCancel={() => setModal(false)}
                    onConfirm={(reason) => run(() => paymentApi.cancelRequest(data.id, reason))} />
            )}
        </div>
    );
}
