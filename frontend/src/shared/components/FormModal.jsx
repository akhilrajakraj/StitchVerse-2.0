import { useState } from 'react';

const inputCls = 'mt-1 w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none';

/**
 * Multi-field dialog. fields: [{ name, label, type: 'text'|'select'|'textarea'|'number', options, required, placeholder }]
 * onConfirm(values) receives { [name]: value }.
 */
export default function FormModal({ title, message, fields, confirmText = 'Confirm', danger = false, busy, onCancel, onConfirm }) {
    const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ''])));
    const set = (n) => (e) => setValues((v) => ({ ...v, [n]: e.target.value }));
    const ok = !busy && fields.every((f) => !f.required || String(values[f.name]).trim() !== '');

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form onSubmit={(e) => { e.preventDefault(); if (ok) onConfirm(values); }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-transparent dark:border-gray-700 max-h-[90vh] overflow-auto">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
                {message && <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">{message}</p>}
                {fields.map((f) => (
                    <label key={f.name} className="block mb-4">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{f.label}{f.required ? ' *' : ''}</span>
                        {f.type === 'select' ? (
                            <select value={values[f.name]} onChange={set(f.name)} className={inputCls}>
                                <option value="">-- Select --</option>
                                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                            </select>
                        ) : f.type === 'textarea' ? (
                            <textarea rows={3} value={values[f.name]} onChange={set(f.name)} placeholder={f.placeholder} className={inputCls} />
                        ) : (
                            <input type={f.type || 'text'} value={values[f.name]} onChange={set(f.name)} placeholder={f.placeholder} className={inputCls} />
                        )}
                    </label>
                ))}
                <div className="flex gap-3">
                    <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200">Cancel</button>
                    <button disabled={!ok} className={`flex-1 py-2.5 rounded-xl font-bold text-white disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'}`}>
                        {busy ? 'Please wait…' : confirmText}
                    </button>
                </div>
            </form>
        </div>
    );
}
