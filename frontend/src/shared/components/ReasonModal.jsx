import { useState } from 'react';

/** Small confirm dialog with an optional/required text field (price, reason, ...). */
export default function ReasonModal({ title, message, label, required = true, type = 'text', confirmText = 'Confirm', danger = false, onCancel, onConfirm, busy }) {
    const [value, setValue] = useState('');
    const canSubmit = !busy && (!label || !required || String(value).trim() !== '');

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-transparent dark:border-gray-700">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
                {message && <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">{message}</p>}
                {label && (
                    <label className="block mb-4">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
                        <input
                            type={type}
                            min={type === 'number' ? 1 : undefined}
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="mt-1 w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            autoFocus
                        />
                    </label>
                )}
                <div className="flex gap-3">
                    <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600">Cancel</button>
                    <button
                        disabled={!canSubmit}
                        onClick={() => onConfirm(value)}
                        className={`flex-1 py-2.5 rounded-xl font-bold text-white disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'}`}
                    >
                        {busy ? 'Please wait…' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
