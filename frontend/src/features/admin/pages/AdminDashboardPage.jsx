import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { apiError } from '../../../shared/services/apiClient';
import ReasonModal from '../../../shared/components/ReasonModal';
import { money, dateStr } from '../../../shared/utils/format';

export default function AdminDashboardPage() {
    const [stats, setStats] = useState(null);
    const [pending, setPending] = useState([]);
    const [flash, setFlash] = useState('');
    const [modal, setModal] = useState(null); // { tailor, action }
    const [busy, setBusy] = useState(false);

    const [tick, setTick] = useState(0);

    useEffect(() => {
        let alive = true;
        Promise.all([adminApi.stats(), adminApi.tailors('pending')])
            .then(([s, t]) => { if (alive) { setStats(s); setPending(t.tailors.slice(0, 5)); } })
            .catch((e) => alive && setFlash(apiError(e, 'Could not load dashboard.')));
        return () => { alive = false; };
    }, [tick]);

    const confirm = async (reason) => {
        setBusy(true);
        try {
            const r = await adminApi.tailorAction(modal.tailor.id, modal.action, reason);
            setFlash(r.message); setModal(null); setTick((t) => t + 1);
        } catch (e) { setFlash(apiError(e)); }
        finally { setBusy(false); }
    };

    const cards = stats && [
        { title: 'Active Customers', value: stats.customers.active, icon: 'ri-user-heart-line', color: 'text-pink-500', bg: 'bg-pink-100 dark:bg-pink-500/10', to: '/admin/customers' },
        { title: 'Approved Tailors', value: stats.tailors.approved, icon: 'ri-store-2-line', color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-500/10', to: '/admin/tailors' },
        { title: 'Pending Approvals', value: stats.tailors.pending, icon: 'ri-time-line', color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-500/10', to: '/admin/tailors' },
        { title: 'Total Requests', value: stats.requests.total, icon: 'ri-shopping-bag-3-line', color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-500/10', to: '/admin/orders' },
        { title: 'Active Designs', value: stats.designs, icon: 'ri-palette-line', color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-500/10', to: '/admin/designs' },
        { title: 'Revenue (paid)', value: money(stats.revenue), icon: 'ri-money-rupee-circle-line', color: 'text-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-500/10', to: '/admin/payments' },
    ];

    const reasonNeeded = modal?.action === 'reject';

    return (
        <>
            <div className="mb-8">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">Admin Control Center</h1>
                <p className="text-gray-600 dark:text-gray-400">Live overview of StitchVerse.</p>
            </div>
            {flash && <div className="mb-6 p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 text-sm font-medium">{flash}</div>}

            {!stats ? <p className="py-10 text-center text-purple-500 animate-pulse">Loading…</p> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {cards.map((c) => (
                        <Link key={c.title} to={c.to} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${c.bg} ${c.color}`}><i className={`${c.icon} text-2xl`}></i></div>
                            <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">{c.title}</h3>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{c.value}</p>
                        </Link>
                    ))}
                </div>
            )}

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Pending Tailor Approvals</h2>
                        <p className="text-sm text-gray-500 mt-1">Review and approve new tailor accounts</p>
                    </div>
                    <Link to="/admin/tailors" className="text-purple-600 dark:text-purple-400 text-sm font-bold hover:underline">View All</Link>
                </div>
                <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
                        {pending.length === 0 && <tr><td className="p-8 text-center text-gray-500">No pending applications 🎉</td></tr>}
                        {pending.map((t) => (
                            <tr key={t.id}>
                                <td className="p-4"><div className="font-bold">{t.full_name}</div><div className="text-gray-500">{t.email}</div></td>
                                <td className="p-4 hidden md:table-cell">{t.address.city}</td>
                                <td className="p-4 hidden md:table-cell capitalize">{t.qualification.replace(/_/g, ' ')}</td>
                                <td className="p-4 hidden md:table-cell text-gray-500">{dateStr(t.applied_at)}</td>
                                <td className="p-4 text-right whitespace-nowrap">
                                    <button onClick={() => setModal({ tailor: t, action: 'approve' })} className="p-2 mr-2 bg-emerald-100 text-emerald-600 hover:bg-emerald-200 rounded-lg" title="Approve"><i className="ri-check-line text-lg"></i></button>
                                    <button onClick={() => setModal({ tailor: t, action: 'reject' })} className="p-2 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg" title="Reject"><i className="ri-close-line text-lg"></i></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {modal && (
                <ReasonModal
                    title={`${reasonNeeded ? 'Reject' : 'Approve'} ${modal.tailor.full_name}?`}
                    message={reasonNeeded ? 'They will be emailed this reason.' : 'They will be able to log in immediately.'}
                    label={reasonNeeded ? 'Reason' : undefined} danger={reasonNeeded} busy={busy}
                    onCancel={() => setModal(null)} onConfirm={confirm}
                />
            )}
        </>
    );
}
