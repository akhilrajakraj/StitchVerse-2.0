const label = (k) => k.replace(/_/g, ' ').replace(/\bcm\b/i, '(cm)');

/** Renders arbitrary JSON (design_details) as readable nested key/value rows. */
export default function DetailTree({ data }) {
    if (data === null || data === undefined || data === '') return <span className="text-gray-400">—</span>;
    if (typeof data !== 'object') return <span>{String(data)}</span>;
    const entries = Object.entries(data).filter(([, v]) => v !== '' && v !== null && v !== undefined);
    if (entries.length === 0) return <span className="text-gray-400">—</span>;
    return (
        <ul className="space-y-1">
            {entries.map(([k, v]) => (
                <li key={k}>
                    <span className="capitalize text-gray-500">{label(k)}:</span>{' '}
                    {typeof v === 'object' ? <div className="ml-4 mt-1"><DetailTree data={v} /></div> : <span>{String(v)}</span>}
                </li>
            ))}
        </ul>
    );
}
