import { dateStr } from '../utils/format';

export default function RequestTimeline({ logs = [] }) {
    if (!logs.length) return null;
    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">Progress</h3>
            <ol className="space-y-4 border-l-2 border-gray-200 dark:border-gray-700 ml-2">
                {logs.map((l, i) => (
                    <li key={i} className="ml-4">
                        <p className="text-sm font-bold text-gray-900 dark:text-white capitalize">{l.to_status.replace(/_/g, ' ')}</p>
                        {l.note && <p className="text-sm text-gray-600 dark:text-gray-400">{l.note}</p>}
                        <p className="text-xs text-gray-400">{dateStr(l.changed_at)}</p>
                    </li>
                ))}
            </ol>
        </div>
    );
}
