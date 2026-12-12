const STYLES = {
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300',
    accepted: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    stitching: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300',
    shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    delivered: 'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300',
    cancelled: 'bg-gray-200 text-gray-700 dark:bg-gray-600/40 dark:text-gray-300',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    removed: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300',
    active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    held: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300',
    released: 'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300',
};

const LABELS = { accepted: 'awaiting payment' };

export default function StatusBadge({ status }) {
    const s = String(status || '').toLowerCase();
    return (
        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold capitalize ${STYLES[s] || STYLES.cancelled}`}>
            {(LABELS[s] || s).replace(/_/g, ' ')}
        </span>
    );
}
