import { useState } from 'react';
import { parseCsv, summarize } from '../../../shared/utils/csv';
import apiClient, { apiError } from '../../../shared/services/apiClient';

const REPORTS = [
    ['customers', 'Customers', 'ri-user-heart-line'], ['tailors', 'Tailors', 'ri-store-2-line'],
    ['designs', 'Designs', 'ri-palette-line'], ['requests', 'Stitch requests', 'ri-scissors-cut-line'],
    ['design-orders', 'Design orders', 'ri-shopping-cart-2-line'], ['payments', 'Payments', 'ri-money-rupee-circle-line'],
    ['feedback', 'Customer feedback', 'ri-star-line'],
];

export default function AdminReportsPage() {
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [busy, setBusy] = useState('');
    const [msg, setMsg] = useState('');
    const [preview, setPreview] = useState(null); // { title, rows }

    const download = async (kind) => {
        setBusy(kind); setMsg('');
        try {
            const r = await apiClient.get(`/admin/reports/${kind}/`, { params: { date_from: from || undefined, date_to: to || undefined }, responseType: 'blob' });
            const url = URL.createObjectURL(r.data);
            const a = document.createElement('a');
            a.href = url; a.download = `stitchverse-${kind}.csv`; a.click();
            URL.revokeObjectURL(url);
        } catch (e) {
            // blob error bodies need decoding
            let text = apiError(e, 'Could not download report.');
            try { const j = JSON.parse(await e.response.data.text()); text = Object.values(j).flat().join(' '); } catch { /* keep default */ }
            setMsg(text);
        } finally { setBusy(''); }
    };

    const openPreview = async (kind, label) => {
        setBusy(kind); setMsg('');
        try {
            const r = await apiClient.get(`/admin/reports/${kind}/`, { params: { date_from: from || undefined, date_to: to || undefined }, responseType: 'blob' });
            setPreview({ title: label, kind, rows: parseCsv(await r.data.text()) });
        } catch (e) { setMsg(apiError(e, 'Could not load report.')); } finally { setBusy(''); }
    };

    const inp = 'px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white';
    return (
        <>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">Reports</h1>
            <p className="text-gray-500 mb-6">Download CSV files that open in Excel or Google Sheets. Optionally limit by date.</p>
            <div className="flex flex-wrap items-center gap-3 mb-6">
                <label className="text-sm text-gray-600 dark:text-gray-300">From <input type="date" className={inp} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                <label className="text-sm text-gray-600 dark:text-gray-300">To <input type="date" className={inp} value={to} onChange={(e) => setTo(e.target.value)} /></label>
            </div>
            {msg && <p className="mb-4 text-red-500 text-sm">{msg}</p>}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {REPORTS.map(([k, label, icon]) => (
                    <div key={k} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 flex items-center gap-4">
                        <span className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-500/10 text-purple-600 flex items-center justify-center text-2xl"><i className={icon}></i></span>
                        <span className="flex-1"><span className="block font-bold text-gray-900 dark:text-white">{label}</span>
                            <span className="text-sm text-gray-500">{busy === k ? 'Preparing…' : (
                                <>
                                    <button disabled={!!busy} onClick={() => download(k)} className="text-purple-600 hover:underline mr-3">Download CSV</button>
                                    <button disabled={!!busy} onClick={() => openPreview(k, label)} className="text-purple-600 hover:underline">View / Print</button>
                                </>
                            )}</span>
                        </span>
                    </div>
                ))}
            </div>
            {preview && (
                <div className="print-report fixed inset-0 z-50 bg-white overflow-auto p-6">
                    <style>{'@media print { body * { visibility: hidden; } .print-report, .print-report * { visibility: visible; } .print-report { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }'}</style>
                    <div className="no-print flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">{preview.title} report</h2>
                        <div className="flex gap-3">
                            <button onClick={() => window.print()} className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 text-sm font-semibold flex items-center gap-2"><i className="ri-printer-line"></i> Print Report</button>
                            <button onClick={() => setPreview(null)} className="px-6 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700">Close</button>
                        </div>
                    </div>
                    <h2 className="hidden print:block text-2xl font-bold mb-1">StitchVerse — {preview.title} report</h2>
                    <p className="text-sm text-gray-500 mb-4">Generated {new Date().toLocaleString()}{from || to ? ` · ${from || '…'} to ${to || '…'}` : ''} · {Math.max(preview.rows.length - 1, 0)} rows</p>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                        {summarize(preview.kind, preview.rows).map((blk) => (
                            <div key={blk.title} className="border border-gray-200 rounded-lg p-4">
                                <h3 className="font-bold text-gray-800 mb-2">{blk.title}</h3>
                                <ul className="text-sm text-gray-700 space-y-1">
                                    {blk.items.map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span>{k}</span><b>{v}</b></li>)}
                                </ul>
                            </div>
                        ))}
                    </div>
                    <table className="w-full text-sm text-left border border-gray-200">
                        <thead className="bg-gray-50"><tr>{(preview.rows[0] || []).map((h, i) => <th key={i} className="p-2 border border-gray-200 font-bold text-gray-700">{h}</th>)}</tr></thead>
                        <tbody>{preview.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="p-2 border border-gray-200 text-gray-800">{c}</td>)}</tr>)}</tbody>
                    </table>
                </div>
            )}
        </>
    );
}
