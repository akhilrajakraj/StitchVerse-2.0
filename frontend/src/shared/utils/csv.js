/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, CRLF, BOM). */
export function parseCsv(text) {
    const src = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (quoted) {
            if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
            else if (ch === '"') quoted = false;
            else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === ',') { row.push(cell); cell = ''; }
        else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && src[i + 1] === '\n') i++;
            row.push(cell); cell = '';
            if (row.length > 1 || row[0] !== '') rows.push(row);
            row = [];
        } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
}

const tally = (rows, col, weightCol) => {
    const h = rows[0] || [];
    const i = h.indexOf(col), w = weightCol ? h.indexOf(weightCol) : -1;
    if (i < 0) return [];
    const m = new Map();
    rows.slice(1).forEach((r) => m.set(r[i], (m.get(r[i]) || 0) + (w >= 0 ? Number(r[w]) || 0 : 1)));
    return [...m.entries()].filter(([k]) => k).sort((a, b) => b[1] - a[1]);
};

/** Summary blocks shown above a printed report (status breakdown + the PHP "Top 5" lists). */
export function summarize(kind, rows) {
    const blocks = [];
    const status = tally(rows, 'Status');
    if (status.length) blocks.push({ title: 'By status', items: status });
    if (kind === 'requests') {
        blocks.push({ title: 'Top 5 customers (by requests)', items: tally(rows, 'Customer').slice(0, 5) });
        blocks.push({ title: 'Top 5 tailors (by jobs)', items: tally(rows, 'Tailor').slice(0, 5) });
    }
    if (kind === 'design-orders') {
        blocks.push({ title: 'Top 5 best-selling designs', items: tally(rows, 'Design', 'Qty').slice(0, 5) });
        blocks.push({ title: 'Top 5 designers', items: tally(rows, 'Tailor', 'Qty').slice(0, 5) });
    }
    return blocks.filter((b) => b.items.length);
}
