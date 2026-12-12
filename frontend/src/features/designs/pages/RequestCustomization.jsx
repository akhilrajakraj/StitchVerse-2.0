import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { shopApi } from '../services/shopApi';
import apiClient, { apiError } from '../../../shared/services/apiClient';
import { money } from '../../../shared/utils/format';

/** Customer asks the design's tailor for changes to a published design (PHP: reqdes.php). */
export default function RequestCustomization() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [design, setDesign] = useState(null);
    const [categories, setCategories] = useState([]);
    const [hasMeasurements, setHasMeasurements] = useState(true);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState({ instructions: '', expected_date: '', priority: 'standard', garment_type: '' });
    const [files, setFiles] = useState([]);

    useEffect(() => {
        let alive = true;
        Promise.all([
            shopApi.design(id),
            apiClient.get('/orders/garment-categories/').then((r) => r.data.categories || []),
            apiClient.get('/accounts/measurements/view/').then((r) => {
                const d = r.data;
                const list = d.data;
                return Array.isArray(list) ? list.length > 0 : !!list && Object.keys(list).length > 0;
            }).catch(() => false),
        ])
            .then(([d, cats, meas]) => {
                if (!alive) return;
                setDesign(d.design || d);
                setCategories(cats);
                setHasMeasurements(meas);
            })
            .catch((e) => alive && setError(apiError(e)))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [id]);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setError('');
        const fd = new FormData();
        fd.append('name', `${design.name} (customization)`);
        fd.append('garment_type', form.garment_type);
        fd.append('fabric', 'As per design');
        fd.append('instructions', form.instructions);
        fd.append('expected_date', form.expected_date);
        fd.append('priority', form.priority);
        fd.append('tailor', design.tailor_id);
        fd.append('reference_design', design.id);
        files.forEach((f) => fd.append('uploaded_images', f));
        try {
            await apiClient.post('/orders/stitchreq/', fd);
            navigate('/customer/stitch-request-details');
        } catch (err) {
            setError(apiError(err));
        } finally {
            setBusy(false);
        }
    };

    if (loading) return <div className="p-16 text-center text-gray-500">Loading…</div>;
    if (!design) return <div className="p-16 text-center text-red-600">{error || 'Design not found.'}</div>;

    const today = new Date().toISOString().slice(0, 10);
    const cover = design.images?.[0]?.image;

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-900">
            <main className="container mx-auto px-6 py-12 max-w-4xl">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
                    <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8">
                        <h1 className="text-3xl font-bold text-white">Request a Customization</h1>
                        <p className="text-purple-100 mt-1">Request changes to “{design.name}” by {design.tailor_name}.</p>
                    </div>

                    {!hasMeasurements ? (
                        <div className="p-8 md:p-16 text-center">
                            <div className="w-24 h-24 rounded-full bg-red-100 mx-auto flex items-center justify-center mb-6"><i className="ri-error-warning-line text-6xl text-red-500"></i></div>
                            <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Measurements Required</h2>
                            <p className="text-gray-600 dark:text-gray-300 mt-4 max-w-md mx-auto">To request a customization, you must first have your measurements saved to your profile. This allows the tailor to know if your request is feasible.</p>
                            <Link to="/customer/measurements" className="mt-8 inline-block bg-pink-600 text-white px-10 py-4 rounded-lg text-lg font-bold hover:bg-pink-700 shadow-lg">Add My Measurements Now</Link>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="p-8 space-y-8">
                            {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
                            <section>
                                <h2 className="text-xl font-bold text-gray-800 dark:text-white border-b pb-3 mb-6 flex items-center"><i className="ri-t-shirt-line text-purple-600 mr-3"></i>Based on this Design</h2>
                                <div className="flex items-start gap-6">
                                    {cover && <img src={cover} alt={design.name} className="w-24 h-32 object-cover rounded-lg border" />}
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-800 dark:text-white">{design.name}</h3>
                                        <p className="text-sm text-gray-500">{design.category?.name}</p>
                                        <p className="text-lg font-bold text-purple-600 mt-2">Base Price: {money(design.price)}</p>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <h2 className="text-xl font-bold text-gray-800 dark:text-white border-b pb-3 mb-6 flex items-center"><i className="ri-edit-2-line text-purple-600 mr-3"></i>Describe Your Customizations</h2>
                                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Garment type*</label>
                                <select required value={form.garment_type} onChange={set('garment_type')} className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg mb-6">
                                    <option value="">-- Choose a Garment --</option>
                                    {categories.map((c) => <option key={c.id} value={c.id}>{c.department} - {c.name}</option>)}
                                </select>
                                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Your desired changes*</label>
                                <textarea required rows={5} value={form.instructions} onChange={set('instructions')}
                                    placeholder="e.g., I would like this dress in a navy blue color. Please change the neckline to a V-neck and add full-length sleeves."
                                    className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
                                <label className="block mt-6 mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Inspiration images for your changes (optional)</label>
                                <input type="file" multiple accept="image/*" onChange={(e) => setFiles([...e.target.files])}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100" />
                            </section>

                            <section>
                                <h2 className="text-xl font-bold text-gray-800 dark:text-white border-b pb-3 mb-6 flex items-center"><i className="ri-calendar-event-line text-purple-600 mr-3"></i>Logistics</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Desired Delivery Date*</label>
                                        <input type="date" required min={today} value={form.expected_date} onChange={set('expected_date')} className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg" />
                                    </div>
                                    <div>
                                        <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Priority</label>
                                        <div className="flex gap-6 mt-3 dark:text-gray-200">
                                            {['standard', 'expedited'].map((p) => (
                                                <label key={p} className="flex items-center capitalize"><input type="radio" name="priority" value={p} checked={form.priority === p} onChange={set('priority')} className="mr-2" />{p}</label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                                <button disabled={busy} className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 font-semibold shadow-lg flex items-center gap-2 disabled:opacity-60">
                                    <i className="ri-send-plane-2-line"></i> {busy ? 'Sending…' : 'Submit Customization Request'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
}
