import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient, { apiError } from '../../../shared/services/apiClient';

export default function ResetPassword() {
    const [params] = useSearchParams();
    const email = params.get('email') || '';
    const token = params.get('token') || '';
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [err, setErr] = useState('');
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (password !== confirm) { setErr('Passwords do not match.'); return; }
        setBusy(true); setErr('');
        try { await apiClient.post('/accounts/reset-password/', { email, token, password }); setDone(true); }
        catch (x) { setErr(apiError(x)); }
        finally { setBusy(false); }
    };

    const input = 'w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500';
    return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
            <form onSubmit={submit} className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-8 space-y-4">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Choose a new password</h1>
                {!email || !token ? <p className="text-red-500 text-sm">This reset link is incomplete. <Link to="/forgot-password" className="font-bold underline">Request a new one</Link>.</p>
                    : done ? <p className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">Password updated. <Link to="/login" className="font-bold underline">Log in</Link></p>
                        : (
                            <>
                                <input type="password" required minLength={8} className={input} placeholder="New password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
                                <input type="password" required minLength={8} className={input} placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                                {err && <p className="text-red-500 text-sm">{err}</p>}
                                <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Saving…' : 'Update password'}</button>
                            </>
                        )}
            </form>
        </div>
    );
}
