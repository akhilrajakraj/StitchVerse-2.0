import { useState } from 'react';

/** Table wrapper shared by admin pages, with a built-in search box. columns: [{ label, render(row) }] */
export default function AdminTable({ columns, rows: allRows, empty = 'Nothing here yet.', rowKey = (r) => r.id, searchable = true }) {
    const [q, setQ] = useState('');
    const needle = q.trim().toLowerCase();
    const rows = needle ? allRows.filter((r) => JSON.stringify(r).toLowerCase().includes(needle)) : allRows;
    return (
        <>
        {searchable && (
            <div className="relative mb-4 max-w-md">
                <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none" />
            </div>
        )}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                    <tr>{columns.map((c) => <th key={c.label} className="p-4 font-bold whitespace-nowrap">{c.label}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
                    {rows.length === 0 && <tr><td colSpan={columns.length} className="p-10 text-center text-gray-500">{empty}</td></tr>}
                    {rows.map((r) => (
                        <tr key={rowKey(r)} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            {columns.map((c) => <td key={c.label} className="p-4 align-top">{c.render(r)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        </>
    );
}

export function FilterTabs({ tabs, value, onChange }) {
    return (
        <div className="flex flex-wrap gap-2 mb-6">
            {tabs.map(([k, l]) => (
                <button key={k} onClick={() => onChange(k)}
                    className={`px-4 py-2 rounded-full text-sm font-bold ${value === k ? 'bg-purple-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'}`}>
                    {l}
                </button>
            ))}
        </div>
    );
}

export function ActionBtn({ color = 'gray', children, ...p }) {
    const c = { green: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200', red: 'bg-red-100 text-red-700 hover:bg-red-200', gray: 'bg-gray-100 text-gray-700 hover:bg-gray-200', purple: 'bg-purple-100 text-purple-700 hover:bg-purple-200' }[color];
    return <button {...p} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${c}`}>{children}</button>;
}
