export const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
export const dateStr = (v) => (v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export const coverOf = (design) =>
    design.images?.length ? (design.images.find((i) => i.is_primary) || design.images[0]).image : null;
