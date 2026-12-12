import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import apiClient, { apiError, API_ROOT } from '../../../shared/services/apiClient';

const field = 'w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-purple-500 outline-none';

/** Tailor edits one of their designs (PHP: upupload.php). New images, if chosen, replace the old ones. */
export default function EditDesignPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [design, setDesign] = useState(null);
    const [categories, setCategories] = useState([]);
    const [form, setForm] = useState({ name: '', description: '', price: '', category: '' });
    const [files, setFiles] = useState([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        Promise.all([apiClient.get(`/designs/${id}/`), apiClient.get('/designs/categories/')])
            .then(([d, c]) => {
                if (!alive) return;
                const x = d.data.data;
                setDesign(x);
                setCategories(c.data);
                setForm({ name: x.name, description: x.description, price: x.price, category: x.category?.id || '' });
            })
            .catch((e) => alive && setError(apiError(e)));
        return () => { alive = false; };
    }, [id]);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        setBusy(true); setError('');
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        files.forEach((f) => fd.append('images', f));
        try {
            await apiClient.patch(`/designs/${id}/`, fd);
            navigate('/tailor/portfolio');
        } catch (err) {
            setError(apiError(err));
            setBusy(false);
        }
    };

    if (!design) return <div className="p-16 text-center text-gray-500">{error || 'Loading…'}</div>;
    const cur = design.images?.[0]?.image;

    return (
        <div className="container mx-auto px-4 md:px-6 py-10 max-w-2xl">
            <Link to="/tailor/portfolio" className="text-purple-600 font-medium"><i className="ri-arrow-left-line mr-1"></i>My designs</Link>
            <form onSubmit={save} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 mt-4 space-y-5">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Update Your Design</h1>
                {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
                <label className="block"><span className="text-sm font-medium dark:text-gray-300">Design name</span>
                    <input required minLength={3} className={field} value={form.name} onChange={set('name')} /></label>
                <label className="block"><span className="text-sm font-medium dark:text-gray-300">Design Type *</span>
                    <select required className={field} value={form.category} onChange={set('category')}>
                        <option value="">-- Select --</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select></label>
                <label className="block"><span className="text-sm font-medium dark:text-gray-300">Description</span>
                    <textarea required rows={4} className={field} value={form.description} onChange={set('description')} /></label>
                <label className="block"><span className="text-sm font-medium dark:text-gray-300">Price (₹)</span>
                    <input required type="number" min="1" step="0.01" className={field} value={form.price} onChange={set('price')} /></label>
                <div>
                    <span className="text-sm font-medium dark:text-gray-300">Current Image</span>
                    {cur && <img src={cur.startsWith('http') ? cur : `${API_ROOT}${cur}`} alt="" className="mt-2 h-40 rounded-lg border object-cover" />}
                </div>
                <label className="block"><span className="text-sm font-medium dark:text-gray-300">Upload New Image (Optional — replaces the current ones)</span>
                    <input type="file" multiple accept="image/*" onChange={(e) => setFiles([...e.target.files])}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:font-semibold file:bg-purple-50 file:text-purple-700" /></label>
                <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Saving…' : 'Save Changes'}</button>
            </form>
        </div>
    );
}
