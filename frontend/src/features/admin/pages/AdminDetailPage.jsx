import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { apiError } from '../../../shared/services/apiClient';
import AdminTable from '../components/AdminTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { money, dateStr } from '../../../shared/utils/format';

const Section = ({ title, children }) => (
    <section className="mb-8">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">{title}</h2>
        {children}
    </section>
);

const requestCols = [
    { label: 'Request', render: (r) => r.name },
    { label: 'Customer', render: (r) => r.customer },
    { label: 'Tailor', render: (r) => r.tailor || '—' },
    { label: 'Price', render: (r) => (r.price ? money(r.price) : '—') },
    { label: 'Submitted', render: (r) => dateStr(r.submitted_at) },
    { label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
];
const orderCols = [
    { label: 'Design', render: (o) => `${o.design} × ${o.quantity}` },
    { label: 'Customer', render: (o) => o.customer },
    { label: 'Total', render: (o) => money(o.total) },
    { label: 'Ordered', render: (o) => dateStr(o.ordered_at) },
    { label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
];

/** Drill-down for one tailor (kind="tailor") or customer (kind="customer"). */
export default function AdminDetailPage({ kind }) {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let alive = true;
        (kind === 'tailor' ? adminApi.tailorDetail(id) : adminApi.customerDetail(id))
            .then((d) => alive && setData(d)).catch((e) => alive && setError(apiError(e)));
        return () => { alive = false; };
    }, [kind, id]);

    if (error) return <p className="text-red-500">{error}</p>;
    if (!data) return <p className="text-center py-10 text-purple-500 animate-pulse">Loading…</p>;
    const person = data.tailor || data.customer;
    const status = person.approval_status || person.status;

    return (
        <>
            <Link to={kind === 'tailor' ? '/admin/tailors' : '/admin/customers'} className="text-purple-600 font-medium"><i className="ri-arrow-left-line mr-1"></i>Back</Link>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 my-6">
                <div className="flex flex-wrap justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{person.full_name}</h1>
                        <p className="text-gray-500">{person.email} · {person.phone}</p>
                        <p className="text-gray-500">{[person.address?.city, person.address?.district, person.address?.pincode].filter(Boolean).join(', ')}</p>
                        {kind === 'tailor' && <p className="text-gray-500 mt-1">{person.specialisation} · <span className="capitalize">{person.qualification?.replace(/_/g, ' ')}</span> · ★ {Number(person.average_rating || 0).toFixed(1)}</p>}
                    </div>
                    <StatusBadge status={status} />
                </div>
            </div>

            {kind === 'customer' && (
                <Section title="Saved measurements">
                    {data.measurements.length === 0 ? <p className="text-gray-500">No measurements saved.</p> : data.measurements.map((m, i) => (
                        <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-4 mb-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            {Object.entries(m).filter(([, v]) => v).map(([k, v]) => (
                                <div key={k}><span className="text-gray-500 capitalize">{k.replace(/_cm|_kg/, '').replace(/_/g, ' ')}:</span> <b>{v}</b></div>
                            ))}
                        </div>
                    ))}
                </Section>
            )}
            <Section title={kind === 'tailor' ? 'Stitching jobs assigned' : 'Custom stitching requests'}><AdminTable columns={requestCols} rows={data.stitch_requests} empty="None yet." searchable={false} /></Section>
            <Section title={kind === 'tailor' ? "Orders for this tailor's designs" : 'Design orders'}><AdminTable columns={orderCols} rows={data.design_orders} empty="None yet." searchable={false} /></Section>
            {kind === 'tailor' && (
                <>
                    <Section title="Uploaded designs">
                        <AdminTable searchable={false} empty="No designs." rows={data.designs} columns={[
                            { label: 'Design', render: (d) => d.name }, { label: 'Price', render: (d) => money(d.price) },
                            { label: 'Uploaded', render: (d) => dateStr(d.created_at) }, { label: 'Status', render: (d) => (d.is_active ? 'Active' : 'Removed') },
                        ]} />
                    </Section>
                    <Section title="Customer feedback & ratings">
                        <AdminTable searchable={false} empty="No feedback yet." rows={data.reviews} columns={[
                            { label: 'Customer', render: (r) => r.reviewer }, { label: 'On', render: (r) => (r.type === 'design' ? 'Design purchase' : 'Custom stitching') },
                            { label: 'Rating', render: (r) => `${r.rating} ★` }, { label: 'Feedback', render: (r) => r.comment }, { label: 'Date', render: (r) => dateStr(r.created_at) },
                        ]} />
                    </Section>
                </>
            )}
        </>
    );
}
