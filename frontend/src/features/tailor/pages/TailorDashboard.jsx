import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { tailorRequestApi } from '../services/tailorRequestApi';
import { money, dateStr } from '../../../shared/utils/format';

const STATUS_LABEL = {
    pending: 'New request', accepted: 'Awaiting payment', paid: 'Paid — start stitching',
    stitching: 'Stitching', shipped: 'Shipped',
};

export default function TailorDashboard() {
    const { user } = useAuth();
    const tailorName = user?.full_name || 'Master Craftsman';
    const [counts, setCounts] = useState({});
    const [earnings, setEarnings] = useState({ released: 0, in_escrow: 0 });
    const [incomingOrders, setIncomingOrders] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        Promise.all([
            tailorRequestApi.stats(),
            tailorRequestApi.list('personal'),
            tailorRequestApi.earnings(),
        ])
            .then(([st, list, earn]) => {
                if (!alive) return;
                setCounts(st.counts || {});
                setEarnings(earn.summary || {});
                const open = (list.stitch_requests || []).filter((r) =>
                    ['pending', 'accepted', 'paid', 'stitching', 'shipped'].includes(r.status));
                setIncomingOrders(open.slice(0, 8));
            })
            .catch(() => { /* leave the dashboard empty rather than showing fake data */ })
            .finally(() => { if (alive) setIsLoading(false); });
        return () => { alive = false; };
    }, []);

    const inProgress = (counts.paid || 0) + (counts.stitching || 0);
    const shopStats = [
        { title: 'New Requests', value: String((counts.pending || 0) + (counts.general_pool || 0)), icon: 'ri-file-list-3-line', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
        { title: 'Awaiting Payment', value: String(counts.accepted || 0), icon: 'ri-time-line', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
        { title: 'In Progress', value: String(inProgress), icon: 'ri-scissors-2-line', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
        { title: 'Earnings Released', value: money(earnings.released || 0), icon: 'ri-wallet-3-line', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
    ];

    if (isLoading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 md:px-6 py-6 font-sans">
            
            {/* --- WORKSPACE WELCOME BANNER --- */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-600 rounded-3xl p-8 md:p-12 text-white shadow-xl shadow-purple-500/20 mb-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                <div className="relative z-10">
                    <span className="text-xs font-bold uppercase bg-white/20 text-white px-3 py-1.5 rounded-full tracking-widest">
                        Artisan Workspace
                    </span>
                    <h1 className="text-3xl md:text-5xl font-extrabold mt-4 mb-2">
                        Welcome to your Studio, {tailorName}! ✂️
                    </h1>
                    <p className="text-purple-100 text-base md:text-lg max-w-2xl">
                        Your custom orders pipeline is active. Review new client measurements or catalog your latest designs to expand your reach.
                    </p>
                </div>
            </div>

            {/* --- QUICK ACTION CONTROLS --- */}
            <div className="mb-10">
                <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Quick Studio Actions</h2>
                <div className="flex flex-wrap gap-4">
                    <Link to="/tailor/upload" className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-purple-700 shadow-md transition-all">
                        <i className="ri-add-line text-lg"></i> Upload New Design
                    </Link>
                    <Link to="/tailor/profile" className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-purple-700 shadow-md transition-all">
                        <i className="ri-user-line text-lg"></i> Update Profile
                    </Link>
                    <Link to="/tailor/portfolio" className="flex items-center gap-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
                        <i className="ri-gallery-line text-lg"></i> Edit Studio Portfolio
                    </Link>
                </div>
            </div>

            {/* --- DASHBOARD STATS METRICS GRID --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {shopStats.map((stat, index) => (
                    <div key={index} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/80">
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                                <i className={`${stat.icon} text-2xl`}></i>
                            </div>
                            <div>
                                <p className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wider">{stat.title}</p>
                                <p className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{stat.value}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* --- ACTIVE STITCH REQUESTS PIPELINE --- */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700/80 overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Incoming Custom Requests</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Stitch requests assigned to your studio workspace</p>
                    </div>
                    <Link to="/tailor/requests" className="text-purple-600 dark:text-purple-400 text-sm font-bold hover:underline">View Pipeline</Link>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-900/40 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100 dark:border-gray-700">
                                <th className="p-4 font-bold">Request</th>
                                <th className="p-4 font-bold">Customer</th>
                                <th className="p-4 font-bold">Status</th>
                                <th className="p-4 font-bold">Needed By</th>
                                <th className="p-4 font-bold text-right">Quote</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {incomingOrders.length === 0 && (
                                <tr><td colSpan={5} className="p-6 text-center text-sm text-gray-500">No open requests right now.</td></tr>
                            )}
                            {incomingOrders.map((order) => (
                                <tr key={order.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/20 transition-colors">
                                    <td className="p-4">
                                        <Link to={`/tailor/requests/${order.id}`} className="font-bold text-gray-900 dark:text-white text-sm hover:underline">{order.name}</Link>
                                    </td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-300 font-medium">{order.customer_info?.name || '—'}</td>
                                    <td className="p-4">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                                            {STATUS_LABEL[order.status] || order.status}
                                        </span>
                                    </td>
                                    <td className="p-4 text-sm text-gray-500 dark:text-gray-400">{dateStr(order.expected_date)}</td>
                                    <td className="p-4 text-sm font-black text-gray-900 dark:text-white text-right">{order.quoted_price ? money(order.quoted_price) : '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}