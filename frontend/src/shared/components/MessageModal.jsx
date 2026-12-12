import { useState } from 'react';
import apiClient, { apiError } from '../services/apiClient';

/** Compose a message (email + in-app) about a stitch request. `to` is only used by admins. */
export default function MessageModal({ requestId, to, recipientLabel, onClose, onSent }) {
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const send = async (e) => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
            await apiClient.post(`/orders/requests/${requestId}/message/`, { subject, message, to });
            onSent?.('Message sent.');
            onClose();
        } catch (err) {
            setError(apiError(err));
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form onSubmit={send} className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-xl">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <i className="ri-mail-send-line text-purple-600"></i> Message {recipientLabel}
                </h3>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <input required maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
                <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your message…"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
                <div className="flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-gray-300 text-gray-700 dark:text-gray-200">Cancel</button>
                    <button disabled={busy} className="px-5 py-2 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700 disabled:opacity-60">{busy ? 'Sending…' : 'Send'}</button>
                </div>
            </form>
        </div>
    );
}
