import { useState } from 'react';
import PageShell from '../components/PageShell';
import apiClient, { apiError } from '../../../shared/services/apiClient';

const field = 'w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500';

export default function ContactPage() {
    const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState({ type: '', text: '' });
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErrors({}); setStatus({ type: '', text: '' });
        try {
            const r = await apiClient.post('/support/contact/', form);
            setStatus({ type: 'ok', text: r.data.message });
            setForm({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            const d = err.response?.data;
            if (err.response?.status === 400 && d && !d.detail) setErrors(Object.fromEntries(Object.entries(d).map(([k, v]) => [k, [].concat(v).join(' ')])));
            else setStatus({ type: 'err', text: err.response?.status === 429 ? 'Too many messages — please try again later.' : apiError(err) });
        } finally { setBusy(false); }
    };

    return (
        <PageShell title="Contact us" subtitle="We usually reply within one working day.">
            <form onSubmit={submit} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 space-y-4">
                {status.text && <p className={`p-3 rounded-xl text-sm font-medium ${status.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{status.text}</p>}
                {[['name', 'Your name', 'text'], ['email', 'Email address', 'email'], ['subject', 'Subject', 'text']].map(([k, ph, t]) => (
                    <div key={k}>
                        <input className={field} type={t} placeholder={ph} value={form[k]} onChange={set(k)} required maxLength={k === 'subject' ? 150 : 100} />
                        {errors[k] && <p className="text-red-500 text-sm mt-1">{errors[k]}</p>}
                    </div>
                ))}
                <div>
                    <textarea className={field} rows="5" placeholder="How can we help?" value={form.message} onChange={set('message')} required maxLength={3000} />
                    {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message}</p>}
                </div>
                <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Sending…' : 'Send message'}</button>
            </form>
        </PageShell>
    );
}
