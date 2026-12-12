import { useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { apiError } from '../../../shared/services/apiClient';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErr(''); setMsg('');
        try { setMsg((await apiClient.post('/accounts/forgot-password/', { email })).data.message); }
        catch (x) { setErr(x.response?.status === 429 ? 'Too many attempts — try again later.' : apiError(x)); }
        finally { setBusy(false); }
    };

    return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
            <form onSubmit={submit} className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-8 space-y-4">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Forgot your password?</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Enter your account email and we'll send you a reset link.</p>
                {msg && <p className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">{msg}</p>}
                {err && <p className="text-red-500 text-sm">{err}</p>}
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address"
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500" />
                <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Sending…' : 'Send reset link'}</button>
                <p className="text-center text-sm"><Link to="/login" className="text-purple-600 font-bold">Back to login</Link></p>
            </form>
        </div>
    );
}
