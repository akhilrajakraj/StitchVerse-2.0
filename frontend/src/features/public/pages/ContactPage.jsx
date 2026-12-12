import { useState } from 'react';
import { img } from '../../../shared/utils/images';
import apiClient, { apiError } from '../../../shared/services/apiClient';

const FAQ = [
    [
        "How do I place a custom stitch request?",
        "Simply sign up for a customer account, go to the \"Stitch Request\" page after logging in, and fill out the form with your design details, measurements, and any inspiration photos. Your request will then be visible to our network of talented tailors."
    ],
    [
        "How can I register as a tailor?",
        "We'd love to have you! Click the \"Tailor Register\" button in the header. You will need to fill out an application with details about your experience and portfolio. Our team will review your application and get back to you."
    ],
    [
        "Is my payment secure?",
        "Absolutely. All payments are processed through a secure gateway. We hold the payment until you confirm that you have received your order as described, ensuring protection for both customers and tailors."
    ]
];

const field = 'w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500';

export default function ContactPage() {
    const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState({ type: '', text: '' });
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true); setErrors({}); setStatus({ type: '', text: '' });
        try {
            const r = await apiClient.post('/support/contact/', form);
            setStatus({ type: 'ok', text: r.data.message });
            setForm({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            const d = err.response?.data;
            if (err.response?.status === 400 && d && !d.detail) setErrors(Object.fromEntries(Object.entries(d).map(([k, v]) => [k, [].concat(v).join(' ')])));
            else setStatus({ type: 'err', text: err.response?.status === 429 ? 'Too many messages — please try again later.' : apiError(err) });
        } finally { setBusy(false); }
    };

    const [open, setOpen] = useState(-1);

    return (
        <main>
            <section className="relative h-[50vh] md:h-[60vh] flex items-center text-white overflow-hidden">
                <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${img('ctabg.jpg')})` }} />
                <div className="absolute inset-0 bg-purple-900 bg-opacity-60 z-10"></div>
                <div className="container mx-auto px-6 relative z-20 text-center">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">Get In Touch</h1>
                    <p className="text-lg md:text-xl text-purple-200 max-w-2xl mx-auto">Have a question, a suggestion, or need support? We're here to help.</p>
                </div>
            </section>

            <section className="py-20 bg-gray-50 dark:bg-gray-900">
                <div className="container mx-auto px-6">
                    <div className="grid lg:grid-cols-5 gap-12">
                        <div className="lg:col-span-2">
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Contact Information</h2>
                            <p className="text-gray-600 dark:text-gray-300 mb-8">Fill out the form and our team will get back to you within 24 hours. You can also reach us through the channels below.</p>
                            <div className="space-y-6">
                                <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                                    <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center shrink-0"><i className="ri-map-pin-2-line text-2xl"></i></div>
                                    <div><p className="font-semibold text-gray-800 dark:text-white">Our Office</p><p className="text-gray-600 dark:text-gray-300">Thiruvananthapuram, Kerala, India</p></div>
                                </div>
                                <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                                    <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center shrink-0"><i className="ri-mail-send-line text-2xl"></i></div>
                                    <div><p className="font-semibold text-gray-800 dark:text-white">Email Us</p><a href="mailto:contact@stitchverse.com" className="text-purple-600 hover:underline">contact@stitchverse.com</a></div>
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submit} className="lg:col-span-3 bg-white dark:bg-gray-800 p-8 md:p-10 rounded-2xl shadow-xl space-y-4">
                            {status.text && <p className={`p-3 rounded-xl text-sm font-medium ${status.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{status.text}</p>}
                            <div className="grid sm:grid-cols-2 gap-6">
                                {[['name', 'Full Name', 'text', 'Your name'], ['email', 'Email Address', 'email', 'you@example.com']].map(([k, label, t, ph]) => (
                                    <div key={k}>
                                        <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
                                        <input className={field} type={t} placeholder={ph} value={form[k]} onChange={set(k)} required maxLength={100} />
                                        {errors[k] && <p className="text-red-500 text-sm mt-1">{errors[k]}</p>}
                                    </div>
                                ))}
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Subject</label>
                                <input className={field} type="text" placeholder="Subject" value={form.subject} onChange={set('subject')} required maxLength={150} />
                                {errors.subject && <p className="text-red-500 text-sm mt-1">{errors.subject}</p>}
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Message</label>
                                <textarea className={field} rows="5" placeholder="How can we help?" value={form.message} onChange={set('message')} required maxLength={3000} />
                                {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message}</p>}
                            </div>
                            <button disabled={busy} className="w-full py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60">{busy ? 'Sending…' : 'Send message'}</button>
                        </form>
                    </div>
                </div>
            </section>

            <section className="py-20 bg-white dark:bg-gray-800">
                <div className="container mx-auto px-6">
                    <div className="text-center mb-16"><h2 className="text-4xl font-bold text-gray-900 dark:text-white">Frequently Asked Questions</h2></div>
                    <div className="max-w-3xl mx-auto space-y-4">
                        {FAQ.map(([q, a], i) => (
                            <div key={q} className="border border-gray-200 dark:border-gray-700 rounded-lg">
                                <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex justify-between items-center text-left p-5 font-semibold text-gray-800 dark:text-white">
                                    <span>{q}</span><i className={`${open === i ? 'ri-subtract-line' : 'ri-add-line'} text-xl`}></i>
                                </button>
                                {open === i && <p className="px-5 pb-5 text-gray-600 dark:text-gray-300">{a}</p>}
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
