import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tailorRequestApi } from '../services/tailorRequestApi';
import { apiError, API_ROOT } from '../../../shared/services/apiClient';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';
import ReasonModal from '../../../shared/components/ReasonModal';
import FormModal from '../../../shared/components/FormModal';
import { composeReason, reasonFields, SHIP_FIELDS } from '../../../shared/utils/formFields';
import MessageModal from '../../../shared/components/MessageModal';
import DetailTree from '../../../shared/components/DetailTree';
import RequestTimeline from '../../../shared/components/RequestTimeline';

const imgUrl = (p) => (p?.startsWith('http') ? p : `${API_ROOT}${p}`);

export default function TailorRequestDetailPage() {
    const { id } = useParams();
    const [req, setReq] = useState(null);
    const [error, setError] = useState('');
    const [flash, setFlash] = useState('');
    const [modal, setModal] = useState(null); // 'accept' | 'reject' | 'message'
    const [busy, setBusy] = useState(false);

    const [tick, setTick] = useState(0);
    const reload = () => setTick((t) => t + 1);

    useEffect(() => {
        let alive = true;
        tailorRequestApi.detail(id)
            .then((d) => alive && setReq(d.stitch_request))
            .catch((e) => alive && setError(apiError(e, 'Request not found.')));
        return () => { alive = false; };
    }, [id, tick]);

    const run = async (fn, okMsg) => {
        setBusy(true);
        setFlash('');
        try {
            await fn();
            setFlash(okMsg);
            setModal(null);
            reload();
        } catch (e) {
            setFlash(apiError(e));
        } finally {
            setBusy(false);
        }
    };

    if (error) return <p className="py-20 text-center text-red-500">{error}</p>;
    if (!req) return <p className="py-20 text-center text-purple-500 animate-pulse">Loading…</p>;

    const personal = !req.is_general_pool;
    const rejection = [...req.status_logs].reverse().find((l) => l.to_status === 'rejected');

    return (
        <div className="container mx-auto px-4 md:px-6 py-8 max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{req.name}</h1>
                <Link to="/tailor/requests" className="text-purple-600 font-medium"><i className="ri-arrow-left-line mr-1"></i>Back</Link>
            </div>

            {flash && <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}

            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 grid sm:grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-500">Status</span><div className="mt-1"><StatusBadge status={req.status} /></div></div>
                <div><span className="text-gray-500">Quoted price</span><p className="font-bold text-gray-900 dark:text-white">{req.quoted_price ? money(req.quoted_price) : '—'}</p></div>
                <div><span className="text-gray-500">Garment</span><p className="font-medium text-gray-900 dark:text-white">{req.garment_type?.name} ({req.garment_type?.department})</p></div>
                <div><span className="text-gray-500">Fabric / colour / pattern</span><p className="font-medium text-gray-900 dark:text-white">{[req.fabric, req.color, req.pattern].filter(Boolean).join(' · ')}</p></div>
                <div><span className="text-gray-500">Needed by</span><p className="font-medium text-gray-900 dark:text-white">{dateStr(req.expected_date)}{req.priority === 'expedited' && <span className="ml-2 text-xs font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full">Expedited</span>}</p></div>
                <div><span className="text-gray-500">Customer</span>
                    <p className="font-medium text-gray-900 dark:text-white">{req.customer_info?.name}{req.customer_info?.city ? ` · ${req.customer_info.city}` : ''}</p>
                    {req.customer_info?.phone && <p className="text-gray-500">{req.customer_info.phone}</p>}
                </div>
                {req.instructions && <div className="sm:col-span-2"><span className="text-gray-500">Instructions</span><p className="text-gray-900 dark:text-white">{req.instructions}</p></div>}
                {req.design_details && Object.keys(req.design_details).length > 0 && (
                    <div className="sm:col-span-2"><span className="text-gray-500">Design details</span>
                        <div className="mt-1 text-gray-900 dark:text-white"><DetailTree data={req.design_details} /></div>
                    </div>
                )}
            </div>

            {Object.keys(req.measurements || {}).length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-3">Measurements</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                        {Object.entries(req.measurements).map(([k, v]) => (
                            <div key={k} className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
                                <p className="text-gray-500 capitalize">{k.replace(/_cm$/, '').replace(/_/g, ' ')}</p>
                                <p className="font-bold text-gray-900 dark:text-white">{v}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {req.images?.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-3">Reference images</h3>
                    <div className="flex flex-wrap gap-3">
                        {req.images.map((im) => (
                            <a key={im.id} href={imgUrl(im.image)} target="_blank" rel="noreferrer">
                                <img src={imgUrl(im.image)} alt="reference" className="h-32 w-32 object-cover rounded-xl border border-gray-200 dark:border-gray-700" />
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {rejection && req.status === 'rejected' && (
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 text-sm"><b>Rejected:</b> {rejection.note}</div>
            )}

            {/* ACTIONS */}
            <div className="flex flex-wrap gap-3">
                {personal && (
                    <button onClick={() => setModal('message')} className="px-6 py-3 rounded-xl font-bold border border-purple-600 text-purple-600 hover:bg-purple-50"><i className="ri-mail-send-line mr-1"></i>Message customer</button>
                )}
                {req.status === 'pending' && (
                    <>
                        <button onClick={() => setModal('accept')} className="px-6 py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700">
                            {personal ? 'Accept & quote price' : 'Claim & quote price'}
                        </button>
                        {personal && (
                            <button onClick={() => setModal('reject')} className="px-6 py-3 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700">Reject</button>
                        )}
                    </>
                )}
                {req.status === 'accepted' && (
                    <>
                        <p className="text-sm text-gray-500 self-center">Waiting for the customer to pay {money(req.quoted_price)}.</p>
                        <button onClick={() => setModal('remove')} className="px-6 py-3 rounded-xl font-bold text-red-600 border border-red-300 hover:bg-red-50">Remove request</button>
                    </>
                )}
                {req.status === 'paid' && (
                    <>
                        <button disabled={busy} onClick={() => run(() => tailorRequestApi.advance(id, 'stitching'), 'Marked as stitching.')} className="px-6 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700">Start stitching</button>
                        <button disabled={busy} onClick={() => setModal('ship')} className="px-6 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700">Mark shipped</button>
                    </>
                )}
                {req.status === 'stitching' && (
                    <button disabled={busy} onClick={() => setModal('ship')} className="px-6 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700">Mark shipped</button>
                )}
            </div>

            <RequestTimeline logs={req.status_logs} />

            {modal === 'accept' && (
                <ReasonModal
                    title="Quote your price" message="The customer will be asked to pay this amount."
                    label="Price (₹)" type="number" confirmText="Accept request" busy={busy}
                    onCancel={() => setModal(null)}
                    onConfirm={(price) => run(() => tailorRequestApi.accept(id, price), 'Accepted. Waiting for payment.')}
                />
            )}
            {modal === 'ship' && (
                <FormModal title="Send shipping details" message="The customer is notified with these details." fields={SHIP_FIELDS} confirmText="Mark shipped" busy={busy}
                    onCancel={() => setModal(null)} onConfirm={(v) => run(() => tailorRequestApi.advance(id, 'shipped', '', v), 'Marked as shipped.')} />
            )}
            {modal === 'remove' && (
                <FormModal title="Remove this request?" message="The customer is notified with your reason." danger busy={busy}
                    fields={reasonFields(['Payment was not received in time', 'Unable to source the required material', 'Unforeseen circumstances', 'Other (specify below)'], 'Reason for removal')} confirmText="Confirm removal"
                    onCancel={() => setModal(null)} onConfirm={(v) => run(() => tailorRequestApi.cancel(id, composeReason(v.preset, v.details)), 'Request removed.')} />
            )}
            {modal === 'message' && (
                <MessageModal requestId={id} recipientLabel="customer" onClose={() => setModal(null)} onSent={setFlash} />
            )}
            {modal === 'reject' && (
                <ReasonModal
                    title="Reject this request?" label="Reason (shown to the customer)" danger confirmText="Reject" busy={busy}
                    onCancel={() => setModal(null)}
                    onConfirm={(reason) => run(() => tailorRequestApi.reject(id, reason), 'Request rejected.')}
                />
            )}
        </div>
    );
}
